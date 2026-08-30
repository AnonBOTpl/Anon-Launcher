use std::fs::{self, File, OpenOptions};
use std::io::Write;
use std::path::PathBuf;
use std::sync::Mutex;

/// Global logger state — initialized once at app startup.
static LOG_FILE: Mutex<Option<File>> = Mutex::new(None);
static LOG_DIR: Mutex<Option<PathBuf>> = Mutex::new(None);

/// Initialize the logger. Creates a timestamped log file in `app_data_dir/logs/`.
/// Safe to call multiple times — only the first call takes effect.
pub fn init(app_data_dir: PathBuf) {
    let mut dir_guard = match LOG_DIR.lock() {
        Ok(g) => g,
        Err(_) => return,
    };
    if dir_guard.is_some() {
        return; // already initialized
    }

    let logs_dir = app_data_dir.join("logs");
    let _ = fs::create_dir_all(&logs_dir);

    let now = chrono_now_filename();
    let path = logs_dir.join(format!("anon_{}.log", now));

    match OpenOptions::new()
        .create(true)
        .append(true)
        .open(&path)
    {
        Ok(file) => {
            let header = format!(
                "=== AnonLauncher log started {} ===\n",
                chrono_now_display()
            );
            let _ = (&file).write_all(header.as_bytes());
            if let Ok(mut f) = LOG_FILE.lock() {
                *f = Some(file);
            }
            *dir_guard = Some(logs_dir);
            eprintln!("[Logger] Log file: {}", path.display());
        }
        Err(e) => {
            eprintln!("[Logger] Failed to create log file {}: {}", path.display(), e);
        }
    }
}

/// Log a message to both stderr and the log file.
/// Format: `[timestamp] message\n`
pub fn log(msg: &str) {
    let timestamp = chrono_now_display();
    let line = format!("[{}] {}\n", timestamp, msg);

    // Always write to stderr
    eprint!("{}", line);

    // Also write to file if initialized
    if let Ok(mut guard) = LOG_FILE.lock() {
        if let Some(ref mut file) = *guard {
            let _ = file.write_all(line.as_bytes());
            let _ = file.flush();
        }
    }
}

/// Get the current log file path (for UI display if needed).
#[allow(dead_code)]
pub fn log_file_path() -> Option<String> {
    if let Ok(guard) = LOG_DIR.lock() {
        if let Some(ref dir) = *guard {
            // Find the most recent .log file
            if let Ok(entries) = fs::read_dir(dir) {
                let mut newest: Option<(std::time::SystemTime, PathBuf)> = None;
                for entry in entries.flatten() {
                    let path = entry.path();
                    if path.extension().map(|e| e == "log").unwrap_or(false) {
                        let modified = path.metadata()
                            .and_then(|m| m.modified())
                            .unwrap_or(std::time::SystemTime::UNIX_EPOCH);
                        if newest.is_none() || modified > newest.as_ref().unwrap().0 {
                            newest = Some((modified, path));
                        }
                    }
                }
                return newest.map(|(_, p)| p.display().to_string());
            }
        }
    }
    None
}

/// Format current time as `YYYY-MM-DD_HH-MM-SS` (safe for filenames).
fn chrono_now_filename() -> String {
    use std::time::{SystemTime, UNIX_EPOCH};
    let secs = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs();

    let (s, m, h, day, mon, year) = epoch_to_ymdhms(secs);
    format!("{}-{:02}-{:02}_{:02}-{:02}-{:02}", year, mon, day, h, m, s)
}

/// Format current time as `YYYY-MM-DD HH:MM:SS`.
fn chrono_now_display() -> String {
    use std::time::{SystemTime, UNIX_EPOCH};
    let secs = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs();

    let (s, m, h, day, mon, year) = epoch_to_ymdhms(secs);
    format!("{}-{:02}-{:02} {:02}:{:02}:{:02}", year, mon, day, h, m, s)
}

/// Convert Unix epoch seconds to (sec, min, hour, day, month, year).
fn epoch_to_ymdhms(secs: u64) -> (u64, u64, u64, u64, u64, u64) {
    let s = secs % 60;
    let total_min = secs / 60;
    let m = total_min % 60;
    let total_h = total_min / 60;
    let h = total_h % 24;
    let total_days = total_h / 24;

    // Days since 1970-01-01
    let mut y = 1970u64;
    let mut day_of_year = total_days;
    loop {
        let days_in_year = if is_leap(y) { 366 } else { 365 };
        if day_of_year < days_in_year {
            break;
        }
        day_of_year -= days_in_year;
        y += 1;
    }

    let leap = is_leap(y);
    let month_days: &[(u64, u64)] = &[
        (1, 31), (2, if leap { 29 } else { 28 }), (3, 31),
        (4, 30), (5, 31), (6, 30), (7, 31), (8, 31),
        (9, 30), (10, 31), (11, 30), (12, 31),
    ];

    let mut mon = 1u64;
    let mut day = day_of_year;
    for &(m_num, m_days) in month_days {
        if day < m_days {
            mon = m_num;
            day += 1; // 1-indexed
            break;
        }
        day -= m_days;
    }

    (s, m, h, day, mon, y)
}

fn is_leap(y: u64) -> bool {
    (y % 4 == 0 && y % 100 != 0) || y % 400 == 0
}
