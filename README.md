# Pocket Printer Studio

<img src="assets/icon.png" width="96" alt="Pocket Printer Studio icon">

A Windows desktop application for designing and printing thermal labels over USB.
Version **1.01** is built with Rust and a WebView2 interface.

![Pocket Printer Studio showing a label with text and a QR code](docs/images/pocket-printer-studio.png)

## Features

- Design labels with text, images, QR codes, barcodes, shapes and PDF pages.
- Move and resize elements on the canvas, adjust their properties and use zoom or fit to view.
- Switch between the design preview and the black-and-white print preview.
- Use 50 × 15 mm labels or 55 mm continuous paper with automatic length adjustment.
- Import CSV or Excel data for batch printing, copies and sequential numbering.
- Save and reopen projects, reuse templates and export a PNG preview.
- Choose English, French or Italian in Settings. Usage instructions and credits are included.

## Printer compatibility and Windows driver

Tested with the **Crafts&Co Mini Pocket Printer (D1S)** in earlier working versions.
Other printers have not been tested. Physical printing with version 1.01 still
needs confirmation on the device.

The application uses the Windows USB device interface and native Windows APIs
(SetupAPI, CreateFile and WriteFile) to send print data directly to the detected
D1S. It relies on the device driver exposing a compatible USB interface in
Windows. It does not install a custom driver or use the Windows print spooler.
A USB connection that only charges the printer will not work.

## Install and use

1. Download the Windows x64 ZIP from [Releases](https://github.com/Cubodellodio/pocket-printer-studio/releases).
2. Extract it and keep WebView2Loader.dll beside PocketPrinterStudio.exe.
3. Install Microsoft Edge WebView2 Runtime if it is not already present.
4. Connect and switch on the printer, then select **Check USB**.
5. Choose the media, add elements and inspect **Print B&W** before printing.

Thermal output is monochrome. Image appearance depends on the paper and print
settings. Printhead density is experimental and may remain stored on the printer.

## Build from source

Install the Windows Rust toolchain and its linker prerequisites, then run:

    cargo test --locked
    cargo build --release --locked

The executable is in target/release/pocket-printer-studio.exe. For distribution,
include the x64 WebView2Loader.dll supplied by the WebView2 build dependencies.
The interface is embedded in the executable. Rust handles USB communication and
local project storage. The UI uses PDF.js, JsBarcode and QR Code Generator.
Third-party licenses are in web/vendor.

## Credits and disclaimer

An idea by CDO, developed with Codex.

No responsibility is accepted for the operation or use of this software.

## License

Pocket Printer Studio is available under the [MIT License](LICENSE). Third-party components retain their respective licenses.
