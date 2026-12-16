use std::{env, path::Path, process::ExitCode};
const USAGE: &str = "FENEK recorded replay; no live execution\n\nfenek list\nfenek verify [export-directory]\nfenek replay kenya-short-rains --output NEW-DIRECTORY\nfenek --version";
fn run(args: &[String]) -> fenek::Result<()> {
    match args.iter().map(String::as_str).collect::<Vec<_>>().as_slice() {
        ["--version"] => println!("fenek {}", env!("CARGO_PKG_VERSION")),
        ["--help"] | ["-h"] => println!("{USAGE}"),
        ["list"] => println!("{}: When did Kenya's short rains begin? (recorded replay)", fenek::RUN),
        ["verify"] => {
            fenek::verify_bundle()?;
            println!("Bundled artifact hashes verified; not scientific validation.");
        }
        ["verify", directory] => {
            fenek::verify_export(Path::new(directory))?;
            println!("Expected export artifacts verified; extra files are not checked. Not scientific validation.");
        }
        ["replay", "kenya-short-rains", "--output", directory] => {
            fenek::replay(Path::new(directory))?;
            println!("Recorded replay; no live execution. Open {}", Path::new(directory).join("report.html").display());
        }
        _ => return Err(std::io::Error::new(std::io::ErrorKind::InvalidInput, USAGE).into()),
    }
    Ok(())
}
fn main() -> ExitCode {
    match run(&env::args().skip(1).collect::<Vec<_>>()) {
        Ok(()) => ExitCode::SUCCESS,
        Err(error) => { eprintln!("fenek: {error}"); ExitCode::FAILURE }
    }
}
