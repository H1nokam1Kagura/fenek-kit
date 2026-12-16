//! Offline export and verification of already-public recorded-run artifacts.
//! This library never executes the underlying meteorological model.
use sha2::{Digest, Sha256};
use std::{error::Error, fs, io, path::Path};
mod assets;
pub type Result<T> = std::result::Result<T, Box<dyn Error>>;
pub const RUN: &str = "kenya-short-rains";

fn check(name: &str, bytes: &[u8], expected: &str) -> Result<()> {
    if format!("{:x}", Sha256::digest(bytes)) != expected {
        return Err(io::Error::new(io::ErrorKind::InvalidData,
            format!("Artifact integrity check failed: {name}")).into());
    }
    Ok(())
}
/// Verify embedded public artifacts, not the scientific validity of the run.
pub fn verify_bundle() -> Result<()> {
    for (name, bytes, hash) in assets::ASSETS { check(name, bytes, hash)?; }
    Ok(())
}
/// Verify expected exported artifacts against the embedded reference.
/// Extra files in the directory are not covered by this check.
pub fn verify_export(directory: &Path) -> Result<()> {
    for (name, _, hash) in assets::ASSETS { check(name, &fs::read(directory.join(name))?, hash)?; }
    Ok(())
}
/// Write a deterministic replay into a new directory. Its parent must exist.
/// An existing output is always refused; a failed write may leave a partial export.
pub fn replay(directory: &Path) -> Result<()> {
    use std::io::Write;
    verify_bundle()?;
    fs::create_dir(directory)?;
    for (name, bytes, _) in assets::ASSETS {
        let mut file = fs::OpenOptions::new().write(true).create_new(true).open(directory.join(name))?;
        file.write_all(bytes)?;
    }
    Ok(())
}
