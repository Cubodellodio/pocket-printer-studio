use std::path::PathBuf;
use tao::{
    dpi::LogicalSize,
    event::{Event, WindowEvent},
    event_loop::{ControlFlow, EventLoop},
    window::{Icon, WindowBuilder},
};
use wry::{WebContext, WebViewBuilder};
#[link(name = "user32")]
extern "system" {
    fn MessageBoxW(h: isize, text: *const u16, caption: *const u16, flags: u32) -> i32;
}
pub fn alert(text: &str) {
    let t = text.encode_utf16().chain(Some(0)).collect::<Vec<_>>();
    let title = "Pocket Printer Studio"
        .encode_utf16()
        .chain(Some(0))
        .collect::<Vec<_>>();
    unsafe {
        MessageBoxW(0, t.as_ptr(), title.as_ptr(), 0x10);
    }
}
pub fn run(url: &str, data: PathBuf) {
    let events = EventLoop::new();
    let window = match WindowBuilder::new()
        .with_title("Pocket Printer Studio")
        .with_window_icon(
            Icon::from_rgba(include_bytes!("../assets/icon.rgba").to_vec(), 256, 256).ok(),
        )
        .with_inner_size(LogicalSize::new(1360., 850.))
        .with_min_inner_size(LogicalSize::new(850., 600.))
        .build(&events)
    {
        Ok(w) => w,
        Err(e) => {
            alert(&e.to_string());
            return;
        }
    };
    let _ = std::fs::create_dir_all(&data);
    let mut context = WebContext::new(Some(data.join("WebView")));
    let view = match WebViewBuilder::new_with_web_context(&mut context)
        .with_url(url)
        .with_devtools(false)
        .with_navigation_handler({
            let allowed = url.to_string();
            move |u| u.starts_with(&allowed)
        })
        .build(&window)
    {
        Ok(v) => v,
        Err(e) => {
            alert(&format!(
                "Impossibile avviare la finestra. Verifica Microsoft Edge WebView2 Runtime. {e}"
            ));
            return;
        }
    };
    events.run(move |event, _, flow| {
        let _ = (&window, &view, &context);
        *flow = ControlFlow::Wait;
        if let Event::WindowEvent {
            event: WindowEvent::CloseRequested,
            ..
        } = event
        {
            *flow = ControlFlow::Exit;
        }
    });
}
