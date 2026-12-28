use std::ffi::c_void;
type Handle = isize;
#[repr(C)]
#[derive(Clone, Copy)]
struct Guid {
    a: u32,
    b: u16,
    c: u16,
    d: [u8; 8],
}
#[repr(C)]
struct Interface {
    size: u32,
    guid: Guid,
    flags: u32,
    reserved: usize,
}
#[link(name = "setupapi")]
extern "system" {
    fn SetupDiGetClassDevsW(g: *const Guid, e: *const u16, w: Handle, flags: u32) -> Handle;
    fn SetupDiEnumDeviceInterfaces(
        h: Handle,
        info: *mut c_void,
        g: *const Guid,
        i: u32,
        out: *mut Interface,
    ) -> i32;
    fn SetupDiGetDeviceInterfaceDetailW(
        h: Handle,
        i: *mut Interface,
        d: *mut c_void,
        n: u32,
        need: *mut u32,
        info: *mut c_void,
    ) -> i32;
    fn SetupDiDestroyDeviceInfoList(h: Handle) -> i32;
}
#[link(name = "kernel32")]
extern "system" {
    fn GetLastError() -> u32;
    fn CreateFileW(
        p: *const u16,
        access: u32,
        share: u32,
        sec: *mut c_void,
        creation: u32,
        flags: u32,
        template: Handle,
    ) -> Handle;
    fn WriteFile(h: Handle, p: *const c_void, n: u32, written: *mut u32, over: *mut c_void) -> i32;
    fn CloseHandle(h: Handle) -> i32;
}
const USB: Guid = Guid {
    a: 0x28d78fad,
    b: 0x5a12,
    c: 0x11d1,
    d: [0xae, 0x5b, 0, 0, 0xf8, 3, 0xa8, 0xc2],
};
pub fn devices() -> Result<Vec<Vec<u16>>, String> {
    unsafe {
        let h = SetupDiGetClassDevsW(&USB, std::ptr::null(), 0, 0x12);
        if h == -1 {
            return Err(format!("Errore enumerazione USB {}", GetLastError()));
        }
        let mut out = Vec::new();
        let mut i = 0;
        loop {
            let mut item = Interface {
                size: std::mem::size_of::<Interface>() as u32,
                guid: USB,
                flags: 0,
                reserved: 0,
            };
            if SetupDiEnumDeviceInterfaces(h, std::ptr::null_mut(), &USB, i, &mut item) == 0 {
                let e = GetLastError();
                SetupDiDestroyDeviceInfoList(h);
                if e != 259 {
                    return Err(format!("Errore USB {e}"));
                }
                break;
            }
            let mut size = 0;
            SetupDiGetDeviceInterfaceDetailW(
                h,
                &mut item,
                std::ptr::null_mut(),
                0,
                &mut size,
                std::ptr::null_mut(),
            );
            if size >= 8 {
                let mut buffer = vec![0u64; (size as usize + 7) / 8];
                let p = buffer.as_mut_ptr() as *mut u8;
                *(p as *mut u32) = if cfg!(target_pointer_width = "64") {
                    8
                } else {
                    6
                };
                if SetupDiGetDeviceInterfaceDetailW(
                    h,
                    &mut item,
                    p as *mut c_void,
                    size,
                    std::ptr::null_mut(),
                    std::ptr::null_mut(),
                ) != 0
                {
                    let ptr = p.add(4) as *const u16;
                    let max = (size as usize - 4) / 2;
                    let mut path = Vec::new();
                    for k in 0..max {
                        let v = *ptr.add(k);
                        path.push(v);
                        if v == 0 {
                            break;
                        }
                    }
                    let s = String::from_utf16_lossy(&path).to_lowercase();
                    if s.contains("vid_09c7&pid_0020") {
                        out.push(path);
                    }
                }
            }
            i += 1;
        }
        Ok(out)
    }
}
pub fn send(data: &[u8]) -> Result<(), String> {
    let paths = devices()?;
    if paths.len() != 1 {
        return Err("Collega e accendi una sola D1S via USB.".into());
    }
    unsafe {
        let h = CreateFileW(
            paths[0].as_ptr(),
            0x40000000,
            3,
            std::ptr::null_mut(),
            3,
            0,
            0,
        );
        if h == -1 {
            return Err(format!("Apertura USB fallita ({})", GetLastError()));
        }
        let mut n = 0;
        let ok = WriteFile(
            h,
            data.as_ptr() as *const c_void,
            data.len() as u32,
            &mut n,
            std::ptr::null_mut(),
        );
        let error = if ok == 0 { GetLastError() } else { 0 };
        CloseHandle(h);
        if ok == 0 || n as usize != data.len() {
            return Err(format!("Invio USB incompleto ({error})"));
        }
        Ok(())
    }
}
