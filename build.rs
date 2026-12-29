use std::{env, fs, path::PathBuf, process::Command};

fn main() {
    println!("cargo:rerun-if-changed=assets/icon.ico");
    if env::var("CARGO_CFG_TARGET_OS").as_deref() != Ok("windows") {
        return;
    }
    let out = PathBuf::from(env::var_os("OUT_DIR").unwrap());
    let icon = PathBuf::from(env::var_os("CARGO_MANIFEST_DIR").unwrap()).join("assets/icon.ico");
    let rc = out.join("app-icon.rc");
    let icon_path = icon.display().to_string().replace('\\', "/");
    fs::write(&rc, format!("1 ICON \"{icon_path}\"\n")).unwrap();
    let msvc = env::var("CARGO_CFG_TARGET_ENV").as_deref() == Ok("msvc");
    let resource = if msvc {
        out.join("app-icon.res")
    } else {
        out.join("app-icon.o")
    };
    let status = if msvc {
        let compiler = env::var_os("RC").unwrap_or_else(|| {
            let kits = PathBuf::from(env::var_os("ProgramFiles(x86)").unwrap_or_default())
                .join("Windows Kits/10/bin");
            let sdk = fs::read_dir(kits)
                .ok()
                .into_iter()
                .flatten()
                .filter_map(Result::ok)
                .map(|e| e.path().join("x64/rc.exe"))
                .filter(|p| p.is_file())
                .max();
            sdk.map(|p| p.into_os_string())
                .unwrap_or_else(|| "rc.exe".into())
        });
        Command::new(compiler)
            .arg("/nologo")
            .arg("/fo")
            .arg(&resource)
            .arg(&rc)
            .status()
    } else {
        let compiler = env::var_os("WINDRES").unwrap_or_else(|| "windres".into());
        Command::new(compiler)
            .arg("-i")
            .arg(&rc)
            .arg("-o")
            .arg(&resource)
            .arg("-O")
            .arg("coff")
            .status()
    }
    .expect("Windows resource compiler required (rc.exe or windres)");
    assert!(status.success(), "Failed to compile application icon");
    println!("cargo:rustc-link-arg={}", resource.display());
}
