#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
mod desktop;
mod usb;
use calamine::{open_workbook_auto_from_rs, Reader};
use include_dir::{include_dir, Dir};
use serde::Deserialize;
use serde_json::json;
use std::{
    io::{Cursor, Read},
    net::TcpListener,
    path::PathBuf,
};
use tiny_http::{Header, Method, Response, Server, StatusCode};
static WEB: Dir<'_> = include_dir!("$CARGO_MANIFEST_DIR/web");
fn response(
    data: impl Into<Vec<u8>>,
    mime: &str,
    status: u16,
) -> Response<std::io::Cursor<Vec<u8>>> {
    Response::from_data(data)
        .with_status_code(StatusCode(status))
        .with_header(Header::from_bytes("Content-Type", mime).unwrap())
        .with_header(Header::from_bytes("Cache-Control", "no-store").unwrap())
        .with_header(Header::from_bytes("X-Content-Type-Options", "nosniff").unwrap())
}
fn err(s: impl ToString) -> Response<std::io::Cursor<Vec<u8>>> {
    response(
        json!({"error":s.to_string()}).to_string().into_bytes(),
        "application/json",
        400,
    )
}
fn read_body(r: &mut tiny_http::Request, max: u64) -> Result<Vec<u8>, String> {
    let mut b = Vec::new();
    r.as_reader()
        .take(max + 1)
        .read_to_end(&mut b)
        .map_err(|e| e.to_string())?;
    if b.len() as u64 > max {
        return Err("File troppo grande".into());
    }
    Ok(b)
}
#[derive(Deserialize)]
struct Job {
    height: usize,
    continuous: bool,
    copies: usize,
    raster: Vec<u8>,
    density: Option<u8>,
}
fn encode_job(j: &Job) -> Result<Vec<u8>, String> {
    if j.height < 8
        || j.height > 8000
        || j.copies < 1
        || j.copies > 100
        || j.raster.len() != 48 * j.height
    {
        return Err("Dati di stampa non validi".into());
    }
    let mut data = vec![0x10, 0xff, 0xf1, 3];
    data.extend([0u8; 12]);
    if let Some(d) = j.density {
        if d > 2 {
            return Err("Densità non valida".into());
        }
        data.extend([0x10, 0xff, 0x10, 0x00, d]);
    }
    if !j.continuous {
        data.extend([0x1f, 0x11, 0x51]);
    }
    data.extend([
        0x1d,
        0x76,
        0x30,
        0,
        48,
        0,
        (j.height & 255) as u8,
        (j.height >> 8) as u8,
    ]);
    data.extend_from_slice(&j.raster);
    if j.continuous {
        data.extend([0x1b, 0x4a, 0x20]);
    } else {
        data.extend([0x1d, 0x0c, 0x1f, 0x11, 0x50]);
    }
    data.extend([0x10, 0xff, 0xf1, 0x45]);
    Ok(data)
}
fn print_job(j: Job) -> Result<(), String> {
    let data = encode_job(&j)?;
    for n in 0..j.copies {
        usb::send(&data)?;
        if n + 1 < j.copies {
            std::thread::sleep(std::time::Duration::from_millis(1200));
        }
    }
    Ok(())
}
fn import_table(bytes: Vec<u8>, excel: bool) -> Result<Vec<Vec<String>>, String> {
    if excel {
        let mut book = open_workbook_auto_from_rs(Cursor::new(bytes)).map_err(|e| e.to_string())?;
        let sheet = book.sheet_names().first().cloned().ok_or("Nessun foglio")?;
        let range = book.worksheet_range(&sheet).map_err(|e| e.to_string())?;
        Ok(range
            .rows()
            .take(5001)
            .map(|row| row.iter().map(|c| c.to_string()).collect())
            .collect())
    } else {
        let mut rdr = csv::ReaderBuilder::new()
            .has_headers(false)
            .flexible(true)
            .delimiter(
                if bytes.iter().take(2048).filter(|&&b| b == b';').count()
                    > bytes.iter().take(2048).filter(|&&b| b == b',').count()
                {
                    b';'
                } else {
                    b','
                },
            )
            .from_reader(bytes.as_slice());
        let mut rows = Vec::new();
        for row in rdr.records().take(5001) {
            rows.push(
                row.map_err(|e| e.to_string())?
                    .iter()
                    .map(str::to_string)
                    .collect(),
            );
        }
        Ok(rows)
    }
}
fn data_dir() -> PathBuf {
    std::env::var_os("LOCALAPPDATA")
        .map(PathBuf::from)
        .unwrap_or_else(std::env::temp_dir)
        .join("PocketPrinterStudio")
}
fn main() {
    let listener = match TcpListener::bind("127.0.0.1:47833") {
        Ok(l) => l,
        Err(_) => {
            desktop::alert(
                "Porta 47833 occupata. Chiudi un'altra istanza di Pocket Printer Studio.",
            );
            return;
        }
    };
    let addr = listener.local_addr().unwrap();
    let server = Server::from_listener(listener, None).expect("Server locale non disponibile");
    let mut token = [0u8; 24];
    getrandom::getrandom(&mut token).expect("Random");
    let token = token.iter().map(|b| format!("{b:02x}")).collect::<String>();
    let url = format!("http://{addr}/");
    if std::env::args().any(|a| a == "--no-browser") {
        println!("Pocket Printer Studio: {url}");
        serve(server, addr, token);
        return;
    }
    std::thread::spawn(move || serve(server, addr, token));
    desktop::run(&url, data_dir());
}
fn serve(server: Server, addr: std::net::SocketAddr, token: String) {
    for mut req in server.incoming_requests() {
        let path = req.url().split('?').next().unwrap_or("/").to_string();
        let method = req.method().clone();
        let host_ok = req
            .headers()
            .iter()
            .any(|h| h.field.equiv("Host") && h.value.as_str() == addr.to_string());
        if !host_ok {
            let _ = req.respond(err("Host non valido"));
            continue;
        }
        let res = if method == Method::Get && path == "/api/status" {
            match usb::devices() {
                Ok(d) => response(
                    json!({"connected":d.len()==1,"count":d.len()})
                        .to_string()
                        .into_bytes(),
                    "application/json",
                    200,
                ),
                Err(e) => err(e),
            }
        } else if method == Method::Post && path.starts_with("/api/") {
            let authorized = req
                .headers()
                .iter()
                .any(|h| h.field.equiv("X-Studio-Token") && h.value.as_str() == token);
            if !authorized {
                err("Richiesta non autorizzata")
            } else if path == "/api/print" {
                match read_body(&mut req, 3_000_000)
                    .and_then(|b| serde_json::from_slice::<Job>(&b).map_err(|e| e.to_string()))
                    .and_then(print_job)
                {
                    Ok(()) => response(b"{\"ok\":true}".to_vec(), "application/json", 200),
                    Err(e) => err(e),
                }
            } else if path == "/api/session/load" {
                let path = data_dir().join("session.json");
                let legacy = std::env::var_os("LOCALAPPDATA")
                    .map(PathBuf::from)
                    .unwrap_or_else(std::env::temp_dir)
                    .join("CraftsCoLabelStudio")
                    .join("session.json");
                let data = std::fs::read(&path).or_else(|e| {
                    if e.kind() == std::io::ErrorKind::NotFound {
                        std::fs::read(legacy)
                    } else {
                        Err(e)
                    }
                });
                match data {
                    Ok(b) => response(b, "application/json", 200),
                    Err(e) if e.kind() == std::io::ErrorKind::NotFound => {
                        response(b"null".to_vec(), "application/json", 200)
                    }
                    Err(e) => err(e),
                }
            } else if path == "/api/session/save" {
                let result = read_body(&mut req, 48_000_000).and_then(|b| {
                    serde_json::from_slice::<serde_json::Value>(&b).map_err(|e| e.to_string())?;
                    let dir = data_dir();
                    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
                    let tmp = dir.join("session.tmp");
                    std::fs::write(&tmp, b).map_err(|e| e.to_string())?;
                    std::fs::rename(tmp, dir.join("session.json")).map_err(|e| e.to_string())?;
                    Ok(())
                });
                match result {
                    Ok(()) => response(
                        json!({"ok":true}).to_string().into_bytes(),
                        "application/json",
                        200,
                    ),
                    Err(e) => err(e),
                }
            } else if path == "/api/table/csv" || path == "/api/table/excel" {
                match read_body(&mut req, 12_000_000)
                    .and_then(|b| import_table(b, path.ends_with("excel")))
                {
                    Ok(rows) => response(
                        json!({"rows":rows}).to_string().into_bytes(),
                        "application/json",
                        200,
                    ),
                    Err(e) => err(e),
                }
            } else {
                err("Endpoint sconosciuto")
            }
        } else if method == Method::Get {
            let file = if path == "/" {
                "index.html"
            } else {
                path.trim_start_matches('/')
            };
            if let Some(f) = WEB.get_file(file) {
                let mime = if file.ends_with(".html") {
                    "text/html; charset=utf-8"
                } else if file.ends_with(".css") {
                    "text/css"
                } else if file.ends_with(".mjs") || file.ends_with(".js") {
                    "text/javascript"
                } else {
                    "text/plain"
                };
                let data = if file == "index.html" {
                    f.contents_utf8()
                        .unwrap_or("")
                        .replace("__TOKEN__", &token)
                        .into_bytes()
                } else {
                    f.contents().to_vec()
                };
                response(data, mime, 200)
            } else {
                response(b"Not found".to_vec(), "text/plain", 404)
            }
        } else {
            err("Metodo non valido")
        };
        let _ = req.respond(res);
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    fn sample(continuous: bool) -> Job {
        Job {
            height: 8,
            continuous,
            copies: 1,
            raster: vec![0; 384],
            density: None,
        }
    }
    #[test]
    fn label_and_roll_commands() {
        let label = encode_job(&sample(false)).unwrap();
        let roll = encode_job(&sample(true)).unwrap();
        assert!(label.windows(3).any(|w| w == [0x1f, 0x11, 0x51]));
        assert!(!roll.windows(3).any(|w| w == [0x1f, 0x11, 0x51]));
        assert!(label
            .windows(8)
            .any(|w| w == [0x1d, 0x76, 0x30, 0, 48, 0, 8, 0]));
        assert!(roll.ends_with(&[0x10, 0xff, 0xf1, 0x45]));
    }
    #[test]
    fn rejects_invalid_jobs() {
        let mut j = sample(false);
        j.raster.pop();
        assert!(encode_job(&j).is_err());
        let mut j = sample(false);
        j.density = Some(3);
        assert!(encode_job(&j).is_err());
        let mut j = sample(false);
        j.copies = 0;
        assert!(encode_job(&j).is_err());
        let mut j = sample(false);
        j.height = 8001;
        assert!(encode_job(&j).is_err());
    }
}
