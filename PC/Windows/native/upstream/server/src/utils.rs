use std::str::FromStr;
use tracing::error;

#[allow(dead_code)]
pub fn handle_result<T, E: std::fmt::Debug>(result: Result<T, E>) -> Option<T> {
    if let Err(err) = result.as_ref() {
        error!("{:?}", err);
    }

    result.ok()
}

pub fn parse_config_field<F: FromStr>(field: &str) -> Option<F> {
    if let Ok(contents) = std::fs::read_to_string("./config.json") {
        if let Ok(config) = serde_json::from_str::<serde_json::Value>(contents.trim_start_matches('\u{feff}')) {
            if let Some(value) = config.get("network").and_then(|network| network.get(field)) {
                let text = value.as_str().map(str::to_owned).unwrap_or_else(|| value.to_string());
                if let Ok(parsed) = text.parse() { return Some(parsed); }
            }
        }
    }
    std::fs::read_to_string("./server.cfg")
        .ok()
        .and_then(|inner| {
            inner
                .lines()
                .find(|line| line.starts_with(field))
                .map(|borrow| borrow.to_string())
                .and_then(|bind| bind.split(' ').nth(1).map(|borrow| borrow.to_string()))
        })
        .and_then(|addr| addr.parse().ok())
}
