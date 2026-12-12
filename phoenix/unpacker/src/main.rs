//! Daucord Phoenix unpacker: reads a Discord Phoenix package (a
//! brotli-compressed tar holding a `files/` tree) and unpacks it into a
//! folder. Only regular files under `files/` are written, and only to
//! destinations that stay inside the target folder.
//!
//! Usage: daucord-phoenix-unpack --unpack-discord <package> <folder>

use std::{
    env,
    fs::{self, File},
    io::{self, BufReader},
    path::{Component, Path},
};

fn main() {
    let mut args = env::args_os().skip(1);
    if !args.next().is_some_and(|arg| arg == "--unpack-discord") {
        eprintln!("usage: daucord-phoenix-unpack --unpack-discord <package> <folder>");
        std::process::exit(2);
    }
    let (Some(package), Some(to)) = (args.next(), args.next()) else {
        eprintln!("usage: daucord-phoenix-unpack --unpack-discord <package> <folder>");
        std::process::exit(2);
    };
    if let Err(err) = unpack(Path::new(&package), Path::new(&to)) {
        eprintln!("unpacking {}: {err}", Path::new(&package).display());
        std::process::exit(1);
    }
}

fn unpack(package: &Path, to: &Path) -> io::Result<()> {
    let file = BufReader::new(File::open(package)?);
    let mut archive = tar::Archive::new(brotli_decompressor::Decompressor::new(file, 1 << 16));
    let mut unpacked = 0usize;
    for entry in archive.entries()? {
        let mut entry = entry?;
        if !entry.header().entry_type().is_file() {
            continue;
        }
        let path = entry.path()?.into_owned();
        let Ok(rel) = path.strip_prefix("files") else {
            continue;
        };
        if rel.as_os_str().is_empty()
            || !rel
                .components()
                .all(|part| matches!(part, Component::Normal(_)))
        {
            continue;
        }
        let dest = to.join(rel);
        if let Some(parent) = dest.parent() {
            fs::create_dir_all(parent)?;
        }
        entry.unpack(&dest)?;
        unpacked += 1;
    }
    if unpacked == 0 {
        return Err(io::Error::other("the package holds no files/"));
    }
    Ok(())
}
