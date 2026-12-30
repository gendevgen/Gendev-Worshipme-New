use serde::Serialize;
use tauri::{AppHandle, Manager, PhysicalPosition, PhysicalSize, WebviewUrl, WebviewWindowBuilder};

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MonitorInfo {
    pub id: String,
    pub name: String,
    pub width: u32,
    pub height: u32,
    pub left: i32,
    pub top: i32,
    pub is_primary: bool,
}

struct ResolvedMonitor {
    monitor: tauri::Monitor,
    is_primary: bool,
    raw_name: String,
}

fn ordered_monitors(app: &AppHandle) -> Result<Vec<ResolvedMonitor>, String> {
    let main_win = app
        .get_webview_window("main")
        .ok_or_else(|| "Operator window not found".to_string())?;
    let monitors = main_win.available_monitors().map_err(|e| e.to_string())?;
    let primary = main_win.primary_monitor().ok().flatten();

    let mut list: Vec<ResolvedMonitor> = monitors
        .into_iter()
        .enumerate()
        .map(|(idx, m)| {
            let size = m.size();
            let pos = m.position();
            let raw_name = m
                .name()
                .cloned()
                .unwrap_or_else(|| format!("Display {}", idx + 1));
            let is_primary = primary
                .as_ref()
                .map(|p| {
                    (p.position().x == pos.x
                        && p.position().y == pos.y
                        && p.size().width == size.width
                        && p.size().height == size.height)
                        || p.name().map(|pn| pn == &raw_name).unwrap_or(false)
                })
                .unwrap_or(idx == 0);
            ResolvedMonitor {
                monitor: m,
                is_primary,
                raw_name,
            }
        })
        .collect();

    // Canonical EasyWorship order: Primary Monitor 1 first, then Secondary/HDMI sorted by (X, Y)
    list.sort_by(|a, b| {
        b.is_primary
            .cmp(&a.is_primary)
            .then_with(|| a.monitor.position().x.cmp(&b.monitor.position().x))
            .then_with(|| a.monitor.position().y.cmp(&b.monitor.position().y))
    });

    Ok(list)
}

pub fn enumerate_monitors(app: &AppHandle) -> Result<Vec<MonitorInfo>, String> {
    let ordered = ordered_monitors(app)?;

    Ok(ordered
        .into_iter()
        .enumerate()
        .map(|(idx, entry)| {
            let size = entry.monitor.size();
            let pos = entry.monitor.position();
            let name = if entry.is_primary {
                format!("Monitor {} (Primary) — {}", idx + 1, entry.raw_name)
            } else {
                format!("Monitor {} (Secondary / HDMI) — {}", idx + 1, entry.raw_name)
            };
            MonitorInfo {
                id: format!("display-{}", idx + 1),
                name,
                width: size.width,
                height: size.height,
                left: pos.x,
                top: pos.y,
                is_primary: entry.is_primary,
            }
        })
        .collect())
}

#[derive(Clone, Copy)]
struct TargetRect {
    x: i32,
    y: i32,
    w: u32,
    h: u32,
    scale: f64,
    is_secondary: bool,
}

fn resolve_target_monitor_rect(
    app: &AppHandle,
    kind: &str,
    monitor_id: &str,
    fullscreen_override: Option<bool>,
    custom_rect: Option<(i32, i32, u32, u32)>,
) -> (Option<TargetRect>, bool) {
    let label = if kind == "stage" { "stage" } else { "projector" };
    if monitor_id == "custom" {
        if let Some((x, y, w, h)) = custom_rect {
            let use_fs = fullscreen_override.unwrap_or(false);
            return (
                Some(TargetRect {
                    x,
                    y,
                    w: w.max(320),
                    h: h.max(240),
                    scale: 1.0,
                    is_secondary: true,
                }),
                use_fs,
            );
        }
    }

    let mut target_rect: Option<TargetRect> = None;
    let mut use_borderless = false;

    if let Ok(monitors) = ordered_monitors(app) {
        if monitors.len() > 1 {
            let requested_idx = monitor_id
                .strip_prefix("display-")
                .and_then(|s| s.parse::<usize>().ok())
                .map(|n| n.saturating_sub(1))
                .unwrap_or(1);

            let candidate = if monitor_id == "display-1" {
                monitors.iter().find(|m| m.is_primary).or_else(|| monitors.first())
            } else {
                monitors
                    .get(requested_idx)
                    .filter(|m| !m.is_primary)
                    .or_else(|| monitors.iter().find(|m| !m.is_primary))
            };

            if let Some(ext_mon) = candidate {
                let pos = ext_mon.monitor.position();
                let size = ext_mon.monitor.size();
                let scale = ext_mon.monitor.scale_factor().max(1.0);
                target_rect = Some(TargetRect {
                    x: pos.x,
                    y: pos.y,
                    w: size.width,
                    h: size.height,
                    scale,
                    is_secondary: !ext_mon.is_primary,
                });
                use_borderless = fullscreen_override.unwrap_or(label == "projector");
            }
        }
    }

    if target_rect.is_none() {
        if let Some((x, y, w, h)) = custom_rect {
            target_rect = Some(TargetRect {
                x,
                y,
                w: w.max(320),
                h: h.max(240),
                scale: 1.0,
                is_secondary: true,
            });
            use_borderless = fullscreen_override.unwrap_or(false);
        }
    }

    (target_rect, use_borderless)
}

fn apply_borderless_geometry(win: &tauri::WebviewWindow, rect: TargetRect, borderless: bool) {
    let _ = win.set_fullscreen(false);
    if borderless {
        let _ = win.set_shadow(false);
        let _ = win.set_decorations(false);
        // CRITICAL on mixed-DPI Windows (e.g., 150% laptop + 100% HDMI projector):
        // Keep resizable=true while moving across monitors so WM_DPICHANGED never clamps SetWindowPos.
        let _ = win.set_resizable(true);
        let _ = win.set_position(PhysicalPosition::new(rect.x, rect.y));
        let _ = win.set_size(PhysicalSize::new(rect.w, rect.h));
        let _ = win.set_position(PhysicalPosition::new(rect.x, rect.y));
        let _ = win.set_size(PhysicalSize::new(rect.w, rect.h));
        let _ = win.set_resizable(false);
        let _ = win.set_shadow(false);
        let _ = win.set_decorations(false);

        // Closed-loop DWM / non-client border compensation on Windows 10/11:
        // `set_position` sets outer_position while `set_size` sets inner_size. Even with decorations(false),
        // Windows can retain an invisible ~7-8px left/right/bottom resize frame (`inner.x > outer.x`),
        // exposing a 7px desktop/taskbar strip on the left TV edge and clipping 7px off the right edge.
        // Shift outer_position negatively by `(inner - outer)` so inner_position lands on exact `(rect.x, rect.y)`.
        for _ in 0..3 {
            let _ = win.set_size(PhysicalSize::new(rect.w, rect.h));
            if let (Ok(outer), Ok(inner)) = (win.outer_position(), win.inner_position()) {
                let frame_left = inner.x - outer.x;
                let frame_top = inner.y - outer.y;
                let target_outer_x = rect.x - frame_left;
                let target_outer_y = rect.y - frame_top;
                if outer.x != target_outer_x || outer.y != target_outer_y {
                    let _ = win.set_position(PhysicalPosition::new(target_outer_x, target_outer_y));
                }
            } else {
                let _ = win.set_position(PhysicalPosition::new(rect.x, rect.y));
            }

            if let (Ok(inner_pos), Ok(inner_sz)) = (win.inner_position(), win.inner_size()) {
                let err_x = inner_pos.x - rect.x;
                let err_y = inner_pos.y - rect.y;
                if err_x == 0 && err_y == 0 && inner_sz.width == rect.w && inner_sz.height == rect.h {
                    break;
                }
                if err_x != 0 || err_y != 0 {
                    if let Ok(cur_outer) = win.outer_position() {
                        let _ = win.set_position(PhysicalPosition::new(
                            cur_outer.x - err_x,
                            cur_outer.y - err_y,
                        ));
                    }
                }
                if inner_sz.width != rect.w || inner_sz.height != rect.h {
                    let _ = win.set_resizable(true);
                    let _ = win.set_size(PhysicalSize::new(rect.w, rect.h));
                    let _ = win.set_resizable(false);
                }
            }
        }

        let _ = win.set_always_on_top(rect.is_secondary);
    } else {
        let _ = win.set_always_on_top(false);
        let _ = win.set_shadow(true);
        let _ = win.set_decorations(true);
        let _ = win.set_resizable(true);
        let win_w = ((rect.w as f64) * 0.78).round().clamp(640.0, 1280.0) as u32;
        let win_h = ((rect.h as f64) * 0.78).round().clamp(400.0, 720.0) as u32;
        let pos_x = rect.x + ((rect.w.saturating_sub(win_w)) / 2) as i32;
        let pos_y = rect.y + ((rect.h.saturating_sub(win_h)) / 2) as i32;
        let _ = win.set_position(PhysicalPosition::new(pos_x, pos_y));
        let _ = win.set_size(PhysicalSize::new(win_w, win_h));
    }
    let _ = win.eval("try{window.dispatchEvent(new Event('resize'));}catch(e){}");
}

pub fn open_clean_output_window(
    app: &AppHandle,
    kind: &str,
    monitor_id: &str,
    fullscreen_override: Option<bool>,
    custom_rect: Option<(i32, i32, u32, u32)>,
) -> Result<(), String> {
    let label = match kind {
        "stage" => "stage",
        _ => "projector",
    };

    let (target_rect, use_borderless) =
        resolve_target_monitor_rect(app, label, monitor_id, fullscreen_override, custom_rect);

    // If targeting secondary HDMI monitor (display-2/3) but no secondary HDMI monitor is connected,
    // do not spawn a floating window covering the operator's primary laptop screen.
    if target_rect.is_none() && monitor_id != "display-1" {
        return Ok(());
    }

    if let Some(existing) = app.get_webview_window(label) {
        if let Some(rect) = target_rect {
            apply_borderless_geometry(&existing, rect, use_borderless);
        } else {
            let _ = existing.set_fullscreen(false);
            let _ = existing.set_always_on_top(false);
            let _ = existing.set_shadow(true);
            let _ = existing.set_decorations(true);
            let _ = existing.set_resizable(true);
            let _ = existing.eval("try{window.dispatchEvent(new Event('resize'));}catch(e){}");
        }
        let _ = existing.unminimize();
        let _ = existing.set_skip_taskbar(true);
        let _ = existing.show();
        if let Some(main_win) = app.get_webview_window("main") {
            let _ = main_win.set_focus();
        }
        return Ok(());
    }

    // CRITICAL for Tauri v2 on Windows:
    // Use WebviewUrl::App("index.html".into()) WITHOUT a query string (query strings inside
    // PathBuf get percent-encoded into `index.html%3Fview=...` on Windows, producing a blank white 404).
    // Pass the view mode via initialization_script before any JS module runs.
    let init_script = format!(
        "window.__WORSHIPME_VIEW__ = '{}'; document.documentElement.style.cssText = 'width:100vw;height:100vh;margin:0;padding:0;border:0;overflow:hidden;background-color:#000000;';",
        label
    );

    let borderless_now = target_rect.is_some() && use_borderless;
    let mut builder = WebviewWindowBuilder::new(app, label, WebviewUrl::App("index.html".into()))
        .title(if label == "stage" {
            "GENDEV WORSHIPME — Stage Display"
        } else {
            "GENDEV WORSHIPME — Live Output (Proyektor)"
        })
        .initialization_script(&init_script)
        .decorations(!borderless_now)
        .shadow(!borderless_now)
        .resizable(true)
        .skip_taskbar(true)
        .focused(false)
        .always_on_top(borderless_now && target_rect.map(|r| r.is_secondary).unwrap_or(false))
        .fullscreen(false)
        .visible(true);

    if let Some(rect) = target_rect {
        let logical_x = (rect.x as f64) / rect.scale;
        let logical_y = (rect.y as f64) / rect.scale;
        let logical_w = (rect.w as f64) / rect.scale;
        let logical_h = (rect.h as f64) / rect.scale;
        if use_borderless {
            builder = builder
                .position(logical_x, logical_y)
                .inner_size(logical_w.max(320.0), logical_h.max(240.0));
        } else {
            let lw = (logical_w * 0.78).clamp(640.0, 1280.0);
            let lh = (logical_h * 0.78).clamp(400.0, 720.0);
            builder = builder
                .position(logical_x + (logical_w - lw) / 2.0, logical_y + (logical_h - lh) / 2.0)
                .inner_size(lw, lh);
        }
    } else {
        builder = builder.inner_size(960.0, 540.0).center();
    }

    let win = builder.build().map_err(|e| e.to_string())?;
    if let Some(rect) = target_rect {
        apply_borderless_geometry(&win, rect, use_borderless);

        // Re-apply physical TV Monitor 2 bounds after WebView2 settles DPI on Windows
        let app_handle = app.clone();
        let label_owned = label.to_string();
        let monitor_id_owned = monitor_id.to_string();
        std::thread::spawn(move || {
            for delay_ms in [140_u64, 240_u64, 420_u64] {
                std::thread::sleep(std::time::Duration::from_millis(delay_ms));
                let app_inner = app_handle.clone();
                let lbl = label_owned.clone();
                let mid = monitor_id_owned.clone();
                let _ = app_handle.run_on_main_thread(move || {
                    if let Some(w) = app_inner.get_webview_window(&lbl) {
                        let (live_rect, _) =
                            resolve_target_monitor_rect(&app_inner, &lbl, &mid, fullscreen_override, custom_rect);
                        apply_borderless_geometry(&w, live_rect.unwrap_or(rect), use_borderless);
                        let _ = w.show();
                    }
                    if rect.is_secondary && use_borderless {
                        if let Some(main_win) = app_inner.get_webview_window("main") {
                            let _ = main_win.set_focus();
                        }
                    }
                });
            }
        });
    }
    let _ = win.show();
    if target_rect.map(|r| r.is_secondary && use_borderless).unwrap_or(false) {
        if let Some(main_win) = app.get_webview_window("main") {
            let _ = main_win.set_focus();
        }
    }
    Ok(())
}

pub fn close_output_window(app: &AppHandle, kind: &str) -> Result<(), String> {
    let label = if kind == "stage" { "stage" } else { "projector" };
    if let Some(win) = app.get_webview_window(label) {
        let _ = win.set_fullscreen(false);
        let _ = win.set_always_on_top(false);
        if win.destroy().is_err() {
            win.close().map_err(|e| e.to_string())?;
        }
    }
    Ok(())
}

pub fn set_output_fullscreen(app: &AppHandle, kind: &str, fullscreen: bool) -> Result<bool, String> {
    let label = if kind == "stage" { "stage" } else { "projector" };
    if let Some(win) = app.get_webview_window(label) {
        if let Ok(monitors) = ordered_monitors(app) {
            // Find whichever monitor currently hosts this window (or fallback to secondary)
            let cur_pos = win.outer_position().ok();
            let matched = cur_pos
                .and_then(|cp| {
                    monitors.iter().find(|m| {
                        let p = m.monitor.position();
                        let s = m.monitor.size();
                        cp.x >= p.x - 16
                            && cp.x < p.x + (s.width as i32)
                            && cp.y >= p.y - 16
                            && cp.y < p.y + (s.height as i32)
                    })
                })
                .or_else(|| monitors.iter().find(|m| !m.is_primary))
                .or_else(|| monitors.first());

            if let Some(entry) = matched {
                let pos = entry.monitor.position();
                let size = entry.monitor.size();
                let rect = TargetRect {
                    x: pos.x,
                    y: pos.y,
                    w: size.width,
                    h: size.height,
                    scale: entry.monitor.scale_factor().max(1.0),
                    is_secondary: !entry.is_primary,
                };
                apply_borderless_geometry(&win, rect, fullscreen);
                return Ok(fullscreen);
            }
        }
        win.set_fullscreen(fullscreen).map_err(|e| e.to_string())?;
        let _ = win.set_decorations(!fullscreen);
        let _ = win.eval("try{window.dispatchEvent(new Event('resize'));}catch(e){}");
        return Ok(fullscreen);
    }
    Ok(false)
}

pub fn is_output_fullscreen(app: &AppHandle, kind: &str) -> Result<bool, String> {
    let label = if kind == "stage" { "stage" } else { "projector" };
    if let Some(win) = app.get_webview_window(label) {
        let fs = win.is_fullscreen().unwrap_or(false);
        let undecorated = !win.is_decorated().unwrap_or(true);
        return Ok(fs || undecorated);
    }
    Ok(false)
}

pub fn is_output_window_open(app: &AppHandle, kind: &str) -> bool {
    let label = if kind == "stage" { "stage" } else { "projector" };
    app.get_webview_window(label).is_some()
}

pub fn sync_output_state(
    app: &AppHandle,
    kind: &str,
    event_name: &str,
    payload: &serde_json::Value,
) {
    let label = if kind == "stage" { "stage" } else { "projector" };
    if let Some(win) = app.get_webview_window(label) {
        if let Ok(raw_json) = serde_json::to_string(payload) {
            if let Ok(quoted_json) = serde_json::to_string(&raw_json) {
                let js = format!(
                    "window.dispatchEvent(new CustomEvent('{}', {{ detail: JSON.parse({}) }}));",
                    event_name, quoted_json
                );
                let _ = win.eval(&js);
            }
        }
    }
}
