use std::{fs, process::Command};
#[test]
fn installed_cli_export_integrity_and_failure_boundaries() {
    let temp = tempfile::tempdir().unwrap();
    let first = temp.path().join("first");
    let second = temp.path().join("second");
    for output in [&first, &second] {
        let result = Command::new(env!("CARGO_BIN_EXE_fenek"))
            .args(["replay", "kenya-short-rains", "--output"]).arg(output).output().unwrap();
        assert!(result.status.success(), "{:?}", result);
        fenek::verify_export(output).unwrap();
    }
    for name in ["record.json", "report.html", "NOTICE", "LICENSE", "manifest.json"] {
        assert_eq!(fs::read(first.join(name)).unwrap(), fs::read(second.join(name)).unwrap());
    }
    let original = fs::read(first.join("report.html")).unwrap();
    assert!(fenek::replay(&first).is_err());
    assert_eq!(fs::read(first.join("report.html")).unwrap(), original);
    let html = String::from_utf8(original).unwrap();
    for required in ["data:image/png;base64,", "Not run", "Timing not recorded", "no live execution", "censored"] {
        assert!(html.contains(required));
    }
    fs::write(first.join("report.html"), b"altered").unwrap();
    assert!(fenek::verify_export(&first).is_err());
    assert!(!Command::new(env!("CARGO_BIN_EXE_fenek"))
        .arg("verify").arg(&first).output().unwrap().status.success());
    fs::remove_file(second.join("NOTICE")).unwrap();
    assert!(fenek::verify_export(&second).is_err());
    assert!(!Command::new(env!("CARGO_BIN_EXE_fenek"))
        .args(["replay", "invented", "--output"]).arg(temp.path().join("invalid"))
        .output().unwrap().status.success());
}
