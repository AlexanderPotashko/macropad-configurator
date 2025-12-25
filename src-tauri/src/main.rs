// Rust backend for MacroPad Configurator
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use serde::{Deserialize, Serialize};
use std::fs;
use std::path::{Path, PathBuf};

// ===== Data Structures =====

#[derive(Debug, Serialize, Deserialize, Clone)]
struct Profile {
    name: String,
    buttons: Vec<Option<Macro>>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
struct Macro {
    #[serde(skip_serializing_if = "Option::is_none")]
    _id: Option<String>,
    name: String,
    #[serde(rename = "type")]
    macro_type: String,
    actions: Vec<Action>,
    #[serde(skip_serializing_if = "Option::is_none")]
    colors: Option<MacroColors>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
struct Action {
    #[serde(rename = "type")]
    action_type: String,
    #[serde(flatten)]
    params: serde_json::Value,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
struct MacroColors {
    #[serde(skip_serializing_if = "Option::is_none")]
    ready: Option<[u8; 3]>,
    #[serde(skip_serializing_if = "Option::is_none")]
    active: Option<[u8; 3]>,
    #[serde(skip_serializing_if = "Option::is_none")]
    wait: Option<[u8; 3]>,
}

#[derive(Debug, Serialize, Deserialize)]
struct ColorConfig {
    ready: [u8; 3],
    active: [u8; 3],
    #[serde(rename = "loop")]
    loop_color: [u8; 3],
    wait: [u8; 3],
    queued: [u8; 3],
    executing: [u8; 3],
    no_macro: [u8; 3],
    error: [u8; 3],
}

#[derive(Debug, Serialize)]
struct DeviceStatus {
    connected: bool,
    path: Option<String>,
    profile_name: Option<String>,
    last_modified: Option<String>,
}

// ===== Helper Functions =====

/// Get the base project directory (d:\Projects\arduino-macropad)
/// Returns path to the parent of 'interface' folder
fn get_project_base_dir() -> Result<PathBuf, String> {
    // Get executable path
    let exe_path = std::env::current_exe()
        .map_err(|e| format!("Failed to get executable path: {}", e))?;
    
    // Get the directory containing the executable
    let exe_dir = exe_path.parent()
        .ok_or("Failed to get executable directory")?;
    
    println!("DEBUG: exe_path = {:?}", exe_path);
    println!("DEBUG: exe_dir = {:?}", exe_dir);
    
    // Check if data/ folder exists in current directory (production in root)
    let data_check = exe_dir.join("data");
    println!("DEBUG: Checking for data at: {:?}", data_check);
    println!("DEBUG: data exists = {}", data_check.exists());
    
    if data_check.exists() && data_check.is_dir() {
        // Production mode: exe is in project root
        println!("DEBUG: Using PRODUCTION mode - exe in root");
        return Ok(exe_dir.to_path_buf());
    }
    
    // Check if we're in target/debug or target/release (dev mode)
    if exe_dir.ends_with("debug") || exe_dir.ends_with("release") {
        // Development mode: go up from target/debug -> target -> src-tauri -> interface -> project_root
        // debug/release -> target -> src-tauri -> interface -> arduino-macropad
        println!("DEBUG: Using DEV mode - navigating up from debug/release");
        let project_root = exe_dir.parent()  // -> target
            .and_then(|p| p.parent())  // -> src-tauri
            .and_then(|p| p.parent())  // -> interface
            .and_then(|p| p.parent())  // -> arduino-macropad (project root)
            .map(|p| p.to_path_buf())
            .ok_or("Failed to navigate to project root from debug/release".to_string())?;
        
        println!("DEBUG: Project root = {:?}", project_root);
        println!("DEBUG: Data path = {:?}", project_root.join("data"));
        return Ok(project_root);
    }
    
    // Fallback: assume exe is in interface/ folder
    // Go up one level to project root
    println!("DEBUG: Using FALLBACK mode");
    exe_dir.parent()
        .map(|p| p.to_path_buf())
        .ok_or("Failed to get project root from exe directory".to_string())
}

// ===== Tauri Commands =====

#[tauri::command]
fn list_macroses(_app_handle: tauri::AppHandle) -> Result<Vec<Macro>, String> {
    // Get path: project_root/data/macroses
    let project_base = get_project_base_dir()?;
    let macroses_dir = project_base.join("data").join("macroses");
    
    let mut macros = Vec::new();
    
    if !macroses_dir.exists() {
        return Err(format!("Macroses directory does not exist: {:?}", macroses_dir));
    }
    
    let entries = fs::read_dir(&macroses_dir)
        .map_err(|e| format!("Failed to read macroses directory: {}", e))?;
    
    for entry in entries {
        let entry = entry.map_err(|e| format!("Failed to read directory entry: {}", e))?;
        let path = entry.path();
        
        if path.extension().and_then(|s| s.to_str()) == Some("json") {
            let content = fs::read_to_string(&path)
                .map_err(|e| format!("Failed to read {:?}: {}", path, e))?;
            
            let mut macro_data: Macro = serde_json::from_str(&content)
                .map_err(|e| format!("Invalid JSON in {:?}: {}", path, e))?;
            
            // Generate _id from filename if not present
            if macro_data._id.is_none() {
                macro_data._id = path.file_stem()
                    .and_then(|s| s.to_str())
                    .map(|s| s.to_string());
            }
            
            macros.push(macro_data);
        }
    }
    
    Ok(macros)
}

#[tauri::command]
fn save_macro_to_library(_app_handle: tauri::AppHandle, macro_data: Macro) -> Result<String, String> {
    // Get path: project_root/data/macroses
    let project_base = get_project_base_dir()?;
    let macroses_dir = project_base.join("data").join("macroses");
    
    fs::create_dir_all(&macroses_dir)
        .map_err(|e| format!("Failed to create macroses directory: {}", e))?;
    
    // Generate ID from macro name if not present
    let macro_id = macro_data._id.clone()
        .unwrap_or_else(|| {
            macro_data.name
                .to_lowercase()
                .replace(" ", "_")
                .chars()
                .filter(|c| c.is_alphanumeric() || *c == '_')
                .collect()
        });
    
    let file_path = macroses_dir.join(format!("{}.json", macro_id));
    
    let json = serde_json::to_string_pretty(&macro_data)
        .map_err(|e| format!("Failed to serialize JSON: {}", e))?;
    
    fs::write(&file_path, json)
        .map_err(|e| format!("Failed to write macro file: {}", e))?;
    
    Ok(macro_id)
}

#[tauri::command]
fn delete_macro_from_library(_app_handle: tauri::AppHandle, macro_id: String) -> Result<(), String> {
    // Get path: project_root/data/macroses
    let project_base = get_project_base_dir()?;
    let macroses_dir = project_base.join("data").join("macroses");
    
    let file_path = macroses_dir.join(format!("{}.json", macro_id));
    
    if !file_path.exists() {
        return Err(format!("Macro file not found: {}", macro_id));
    }
    
    fs::remove_file(&file_path)
        .map_err(|e| format!("Failed to delete macro file: {}", e))?;
    
    Ok(())
}

#[tauri::command]
fn list_profiles(_app_handle: tauri::AppHandle) -> Result<Vec<Profile>, String> {
    // Read profiles from data/profiles/*.json
    let project_base = get_project_base_dir()?;
    let profiles_dir = project_base.join("data").join("profiles");
    
    if !profiles_dir.exists() {
        return Err(format!("Profiles directory not found: {:?}", profiles_dir));
    }
    
    let entries = fs::read_dir(&profiles_dir)
        .map_err(|e| format!("Failed to read profiles directory: {}", e))?;
    
    let mut profiles = Vec::new();
    
    for entry in entries {
        let entry = entry.map_err(|e| format!("Failed to read directory entry: {}", e))?;
        let path = entry.path();
        
        if path.extension().and_then(|s| s.to_str()) == Some("json") {
            let content = fs::read_to_string(&path)
                .map_err(|e| format!("Failed to read {:?}: {}", path, e))?;
            
            let profile: Profile = serde_json::from_str(&content)
                .map_err(|e| format!("Invalid JSON in {:?}: {}", path, e))?;
            
            profiles.push(profile);
        }
    }
    
    profiles.sort_by(|a, b| a.name.cmp(&b.name));
    
    Ok(profiles)
}

#[tauri::command]
fn detect_macropad() -> Result<DeviceStatus, String> {
    // Try to find E:\ drive (Windows) or MacroPad mount point
    let possible_paths = vec!["E:\\", "D:\\", "F:\\"];
    
    for path_str in possible_paths {
        let path = Path::new(path_str);
        if path.exists() {
            // Check if it's actually a MacroPad by looking for boot_out.txt or code.py
            let boot_file = path.join("boot_out.txt");
            let code_file = path.join("code.py");
            
            if boot_file.exists() || code_file.exists() {
                // Read current profile from data/current_profile.json
                let current_profile_file = path.join("data").join("current_profile.json");
                let profile_name = if current_profile_file.exists() {
                    fs::read_to_string(&current_profile_file)
                        .ok()
                        .and_then(|content| serde_json::from_str::<serde_json::Value>(&content).ok())
                        .and_then(|json| json.get("current").and_then(|v| v.as_str()).map(|s| s.to_string()))
                        .and_then(|profile_path| {
                            // Extract profile name from path (e.g., "data/profiles/wark.json" -> "wark")
                            Path::new(&profile_path)
                                .file_stem()
                                .and_then(|stem| stem.to_str())
                                .map(|s| s.to_string())
                        })
                } else {
                    None
                };
                
                return Ok(DeviceStatus {
                    connected: true,
                    path: Some(path_str.to_string()),
                    profile_name,
                    last_modified: None,
                });
            }
        }
    }
    
    Ok(DeviceStatus {
        connected: false,
        path: None,
        profile_name: None,
        last_modified: None,
    })
}

#[tauri::command]
fn load_colors(device_path: String) -> Result<ColorConfig, String> {
    let path = PathBuf::from(device_path).join("button_colors.json");
    let content = fs::read_to_string(&path)
        .map_err(|e| format!("Failed to read button_colors.json: {}", e))?;
    
    let config: ColorConfig = serde_json::from_str(&content)
        .map_err(|e| format!("Invalid JSON in button_colors.json: {}", e))?;
    
    Ok(config)
}

#[tauri::command]
fn load_local_colors(_app_handle: tauri::AppHandle) -> Result<ColorConfig, String> {
    let project_base = get_project_base_dir()?;
    let path = project_base.join("data").join("button_colors.json");
    
    let content = fs::read_to_string(&path)
        .map_err(|e| format!("Failed to read button_colors.json: {}", e))?;
    
    let config: ColorConfig = serde_json::from_str(&content)
        .map_err(|e| format!("Invalid JSON in button_colors.json: {}", e))?;
    
    Ok(config)
}

#[tauri::command]
fn save_colors(device_path: String, config: ColorConfig) -> Result<(), String> {
    let path = PathBuf::from(device_path).join("button_colors.json");
    
    // Create backup
    if path.exists() {
        let backup_path = path.with_extension("json.bak");
        fs::copy(&path, &backup_path)
            .map_err(|e| format!("Failed to create backup: {}", e))?;
    }
    
    let json = serde_json::to_string_pretty(&config)
        .map_err(|e| format!("Failed to serialize JSON: {}", e))?;
    
    fs::write(&path, json)
        .map_err(|e| format!("Failed to write button_colors.json: {}", e))?;
    
    Ok(())
}

#[tauri::command]
fn save_local_colors(_app_handle: tauri::AppHandle, config: ColorConfig) -> Result<(), String> {
    let project_base = get_project_base_dir()?;
    let path = project_base.join("data").join("button_colors.json");
    
    // Create backup
    if path.exists() {
        let backup_path = path.with_extension("json.bak");
        fs::copy(&path, &backup_path)
            .map_err(|e| format!("Failed to create backup: {}", e))?;
    }
    
    let json = serde_json::to_string_pretty(&config)
        .map_err(|e| format!("Failed to serialize JSON: {}", e))?;
    
    fs::write(&path, json)
        .map_err(|e| format!("Failed to write button_colors.json: {}", e))?;
    
    Ok(())
}

#[tauri::command]
fn validate_macro(macro_data: Macro) -> Result<bool, String> {
    // Basic validation
    if macro_data.name.is_empty() {
        return Err("Macro name cannot be empty".to_string());
    }
    
    if !["once", "hold", "toggle"].contains(&macro_data.macro_type.as_str()) {
        return Err(format!("Invalid macro type: {}", macro_data.macro_type));
    }
    
    if macro_data.actions.is_empty() {
        return Err("Macro must have at least one action".to_string());
    }
    
    // Validate each action
    for (idx, action) in macro_data.actions.iter().enumerate() {
        let action_type = action.action_type.as_str();
        
        match action_type {
            "press" | "release" => {
                if !action.params.get("key").is_some() {
                    return Err(format!("Action {}: 'key' parameter required", idx + 1));
                }
            }
            "type" => {
                if !action.params.get("text").is_some() {
                    return Err(format!("Action {}: 'text' parameter required", idx + 1));
                }
            }
            "mouse_click" => {
                if let Some(button) = action.params.get("button") {
                    if let Some(b) = button.as_u64() {
                        if b < 1 || b > 3 {
                            return Err(format!("Action {}: button must be 1, 2, or 3", idx + 1));
                        }
                    }
                }
            }
            "wait" => {
                if let Some(duration) = action.params.get("duration") {
                    if let Some(d) = duration.as_f64() {
                        if d <= 0.0 {
                            return Err(format!("Action {}: wait duration must be > 0", idx + 1));
                        }
                    }
                }
            }
            _ => {
                return Err(format!("Action {}: unknown action type '{}'", idx + 1, action_type));
            }
        }
    }
    
    Ok(true)
}

#[tauri::command]
fn save_profile(_app_handle: tauri::AppHandle, profile: Profile) -> Result<(), String> {
    let project_base = get_project_base_dir()?;
    let profiles_dir = project_base.join("data").join("profiles");
    
    fs::create_dir_all(&profiles_dir)
        .map_err(|e| format!("Failed to create profiles directory: {}", e))?;
    
    let filename = format!("{}.json", profile.name.to_lowercase());
    let file_path = profiles_dir.join(&filename);
    
    // Backup existing file
    if file_path.exists() {
        let backup_path = file_path.with_extension("json.bak");
        fs::copy(&file_path, &backup_path)
            .map_err(|e| format!("Failed to create backup: {}", e))?;
    }
    
    let json = serde_json::to_string_pretty(&profile)
        .map_err(|e| format!("Failed to serialize profile: {}", e))?;
    
    fs::write(&file_path, json)
        .map_err(|e| format!("Failed to write profile file: {}", e))?;
    
    Ok(())
}

#[tauri::command]
fn create_profile(_app_handle: tauri::AppHandle, name: String) -> Result<Profile, String> {
    let project_base = get_project_base_dir()?;
    let profiles_dir = project_base.join("data").join("profiles");
    
    fs::create_dir_all(&profiles_dir)
        .map_err(|e| format!("Failed to create profiles directory: {}", e))?;
    
    // Create empty profile with 12 null buttons
    let new_profile = Profile {
        name: name.clone(),
        buttons: vec![None; 12],
    };
    
    let filename = format!("{}.json", name.to_lowercase());
    let file_path = profiles_dir.join(&filename);
    
    if file_path.exists() {
        return Err(format!("Profile '{}' already exists", name));
    }
    
    let json = serde_json::to_string_pretty(&new_profile)
        .map_err(|e| format!("Failed to serialize profile: {}", e))?;
    
    fs::write(&file_path, json)
        .map_err(|e| format!("Failed to write profile file: {}", e))?;
    
    Ok(new_profile)
}

#[tauri::command]
fn delete_profile(_app_handle: tauri::AppHandle, name: String) -> Result<(), String> {
    let project_base = get_project_base_dir()?;
    let profiles_dir = project_base.join("data").join("profiles");
    
    let filename = format!("{}.json", name.to_lowercase());
    let file_path = profiles_dir.join(&filename);
    
    if !file_path.exists() {
        return Err(format!("Profile '{}' not found", name));
    }
    
    fs::remove_file(&file_path)
        .map_err(|e| format!("Failed to delete profile: {}", e))?;
    
    Ok(())
}

#[tauri::command]
fn get_current_profile(_app_handle: tauri::AppHandle) -> Result<String, String> {
    let project_base = get_project_base_dir()?;
    let current_file = project_base.join("data").join("current_profile.json");
    
    if current_file.exists() {
        let content = fs::read_to_string(&current_file)
            .map_err(|e| format!("Failed to read current profile: {}", e))?;
        
        // Parse JSON and extract profile path
        let json: serde_json::Value = serde_json::from_str(&content)
            .map_err(|e| format!("Failed to parse current_profile.json: {}", e))?;
        
        let profile_path = json["current"].as_str()
            .ok_or("Missing 'current' field in current_profile.json")?;
        
        // Load profile and return its name
        let profile_file = project_base.join(profile_path);
        if profile_file.exists() {
            let profile_content = fs::read_to_string(&profile_file)
                .map_err(|e| format!("Failed to read profile file: {}", e))?;
            let profile: Profile = serde_json::from_str(&profile_content)
                .map_err(|e| format!("Failed to parse profile: {}", e))?;
            Ok(profile.name.to_lowercase())
        } else {
            Err(format!("Profile file not found: {}", profile_path))
        }
    } else {
        Ok("wark".to_string()) // Default
    }
}

#[tauri::command]
fn set_current_profile(_app_handle: tauri::AppHandle, name: String) -> Result<(), String> {
    let project_base = get_project_base_dir()?;
    let current_file = project_base.join("data").join("current_profile.json");
    
    // Find profile file by name
    let profiles_dir = project_base.join("data").join("profiles");
    let profile_filename = format!("{}.json", name.to_lowercase());
    let profile_path = format!("data/profiles/{}", profile_filename);
    
    // Verify profile exists
    let full_path = project_base.join(&profile_path);
    if !full_path.exists() {
        return Err(format!("Profile file not found: {}", profile_path));
    }
    
    // Write JSON with path
    let json = serde_json::json!({
        "current": profile_path
    });
    
    fs::write(&current_file, serde_json::to_string_pretty(&json).unwrap())
        .map_err(|e| format!("Failed to write current profile: {}", e))
}

// ===== Transfer to Device =====

#[derive(Debug, Serialize)]
struct DetectedDevice {
    path: String,
    drive_letter: String,
    has_code_py: bool,
}

#[tauri::command]
fn find_macropad_devices() -> Result<Vec<DetectedDevice>, String> {
    let mut devices = Vec::new();
    let possible_drives = vec!["E:\\", "D:\\", "F:\\", "G:\\", "H:\\"];
    
    for drive in possible_drives {
        let path = Path::new(drive);
        if path.exists() {
            let code_py = path.join("code.py");
            let boot_out = path.join("boot_out.txt");
            
            if code_py.exists() || boot_out.exists() {
                devices.push(DetectedDevice {
                    path: drive.to_string(),
                    drive_letter: drive.chars().next().unwrap_or('?').to_string(),
                    has_code_py: code_py.exists(),
                });
            }
        }
    }
    
    Ok(devices)
}

#[tauri::command]
fn transfer_to_device(_app_handle: tauri::AppHandle, device_path: String) -> Result<String, String> {
    let project_base = get_project_base_dir()?;
    let target_path = PathBuf::from(&device_path);
    
    if !target_path.exists() {
        return Err(format!("Device path does not exist: {}", device_path));
    }
    
    // Check if it's a valid MacroPad device
    let code_py = target_path.join("code.py");
    if !code_py.exists() {
        return Err("Selected folder is not a MacroPad device (code.py not found)".to_string());
    }
    
    let mut copied_files = Vec::new();
    
    // 1. Copy button_colors.json
    let colors_src = project_base.join("data").join("button_colors.json");
    let colors_dst = target_path.join("data").join("button_colors.json");
    
    if colors_src.exists() {
        // Create data directory if it doesn't exist
        let data_dir = target_path.join("data");
        if !data_dir.exists() {
            fs::create_dir_all(&data_dir)
                .map_err(|e| format!("Failed to create data directory: {}", e))?;
        }
        
        if colors_dst.exists() {
            let backup = target_path.join("data").join("button_colors.json.bak");
            fs::copy(&colors_dst, &backup)
                .map_err(|e| format!("Failed to backup button_colors.json: {}", e))?;
        }
        
        fs::copy(&colors_src, &colors_dst)
            .map_err(|e| format!("Failed to copy button_colors.json: {}", e))?;
        copied_files.push("data/button_colors.json".to_string());
    }
    
    // 2. Copy current_profile.json
    let current_profile_src = project_base.join("data").join("current_profile.json");
    let current_profile_dst = target_path.join("data").join("current_profile.json");
    
    if current_profile_src.exists() {
        fs::copy(&current_profile_src, &current_profile_dst)
            .map_err(|e| format!("Failed to copy current_profile.json: {}", e))?;
        copied_files.push("data/current_profile.json".to_string());
    }
    
    // 3. Copy entire profiles directory
    let profiles_src_dir = project_base.join("data").join("profiles");
    let profiles_dst_dir = target_path.join("data").join("profiles");
    
    // Remove old profiles directory if exists (with retries)
    if profiles_dst_dir.exists() {
        for attempt in 0..3 {
            match fs::remove_dir_all(&profiles_dst_dir) {
                Ok(_) => break,
                Err(e) => {
                    if attempt < 2 {
                        std::thread::sleep(std::time::Duration::from_millis(500));
                    } else {
                        return Err(format!("Failed to remove old profiles after 3 attempts: {}", e));
                    }
                }
            }
        }
        std::thread::sleep(std::time::Duration::from_millis(200));
    }
    
    // Copy profiles directory
    copy_dir_recursive(&profiles_src_dir, &profiles_dst_dir)?;
    copied_files.push("data/profiles/".to_string());
    
    Ok(format!("Successfully transferred: {}", copied_files.join(", ")))
}

#[tauri::command]
fn transfer_python_files(_app_handle: tauri::AppHandle, device_path: String) -> Result<String, String> {
    let project_base = get_project_base_dir()?;
    let target_path = PathBuf::from(&device_path);
    
    if !target_path.exists() {
        return Err(format!("Device path does not exist: {}", device_path));
    }
    
    // Check if it's a valid MacroPad device
    let code_py = target_path.join("code.py");
    if !code_py.exists() {
        return Err("Selected folder is not a MacroPad device (code.py not found)".to_string());
    }
    
    // List of Python files to copy
    let python_files = vec![
        "code.py",
        "profile_manager.py",
        "color_manager.py",
        "display_manager.py",
        "key_mapping.py",
        "logger.py",
        "macro_engine.py",
        "macro_parser.py",
    ];
    
    let mut copied_files = Vec::new();
    
    for filename in python_files {
        let src = project_base.join(filename);
        let dst = target_path.join(filename);
        
        if src.exists() {
            // Remove destination file first to avoid access denied
            if dst.exists() {
                let _ = fs::remove_file(&dst);
                std::thread::sleep(std::time::Duration::from_millis(100));
            }
            
            // Retry copy up to 3 times
            let mut success = false;
            for attempt in 0..3 {
                match fs::copy(&src, &dst) {
                    Ok(_) => {
                        success = true;
                        break;
                    }
                    Err(_) if attempt < 2 => {
                        std::thread::sleep(std::time::Duration::from_millis(200));
                    }
                    Err(e) => {
                        return Err(format!("Failed to copy {}: {}", filename, e));
                    }
                }
            }
            
            if success {
                copied_files.push(filename.to_string());
            }
        }
    }
    
    Ok(format!("Successfully transferred {} Python files: {}", copied_files.len(), copied_files.join(", ")))
}

#[tauri::command]
fn transfer_data_files(_app_handle: tauri::AppHandle, device_path: String) -> Result<String, String> {
    let project_base = get_project_base_dir()?;
    let target_path = PathBuf::from(&device_path);
    
    if !target_path.exists() {
        return Err(format!("Device path does not exist: {}", device_path));
    }
    
    // Check if it's a valid MacroPad device
    let code_py = target_path.join("code.py");
    if !code_py.exists() {
        return Err("Selected folder is not a MacroPad device (code.py not found)".to_string());
    }
    
    let mut copied_files = Vec::new();
    
    // Create data directory if it doesn't exist
    let data_dir = target_path.join("data");
    if !data_dir.exists() {
        fs::create_dir_all(&data_dir)
            .map_err(|e| format!("Failed to create data directory: {}", e))?;
    }
    
    // 1. Copy button_colors.json
    let colors_src = project_base.join("data").join("button_colors.json");
    let colors_dst = data_dir.join("button_colors.json");
    
    if colors_src.exists() {
        if colors_dst.exists() {
            let _ = fs::remove_file(&colors_dst);
            std::thread::sleep(std::time::Duration::from_millis(100));
        }
        
        fs::copy(&colors_src, &colors_dst)
            .map_err(|e| format!("Failed to copy button_colors.json: {}", e))?;
        copied_files.push("button_colors.json".to_string());
    }
    
    // 2. Copy current_profile.json
    let current_profile_src = project_base.join("data").join("current_profile.json");
    let current_profile_dst = data_dir.join("current_profile.json");
    
    if current_profile_src.exists() {
        if current_profile_dst.exists() {
            let _ = fs::remove_file(&current_profile_dst);
            std::thread::sleep(std::time::Duration::from_millis(100));
        }
        
        fs::copy(&current_profile_src, &current_profile_dst)
            .map_err(|e| format!("Failed to copy current_profile.json: {}", e))?;
        copied_files.push("current_profile.json".to_string());
    }
    
    // 3. Copy profiles directory
    let profiles_src_dir = project_base.join("data").join("profiles");
    let profiles_dst_dir = data_dir.join("profiles");
    
    // Remove old profiles directory if exists (with retries)
    if profiles_dst_dir.exists() {
        for attempt in 0..3 {
            match fs::remove_dir_all(&profiles_dst_dir) {
                Ok(_) => break,
                Err(e) => {
                    if attempt < 2 {
                        std::thread::sleep(std::time::Duration::from_millis(500));
                    } else {
                        return Err(format!("Failed to remove old profiles after 3 attempts: {}", e));
                    }
                }
            }
        }
        std::thread::sleep(std::time::Duration::from_millis(200));
    }
    
    // Copy profiles directory
    copy_dir_recursive(&profiles_src_dir, &profiles_dst_dir)?;
    copied_files.push("profiles/".to_string());
    
    Ok(format!("Successfully transferred data files: {}", copied_files.join(", ")))
}

// Helper function to copy directory recursively
fn copy_dir_recursive(src: &PathBuf, dst: &PathBuf) -> Result<(), String> {
    fs::create_dir_all(dst)
        .map_err(|e| format!("Failed to create directory {:?}: {}", dst, e))?;
    
    let entries = fs::read_dir(src)
        .map_err(|e| format!("Failed to read directory {:?}: {}", src, e))?;
    
    for entry in entries {
        let entry = entry.map_err(|e| format!("Failed to read entry: {}", e))?;
        let src_path = entry.path();
        let file_name = entry.file_name();
        let dst_path = dst.join(&file_name);
        
        if src_path.is_dir() {
            copy_dir_recursive(&src_path, &dst_path)?;
        } else {
            // Try to remove existing file first to avoid access denied errors
            if dst_path.exists() {
                let _ = fs::remove_file(&dst_path);
                std::thread::sleep(std::time::Duration::from_millis(100));
            }
            
            // Retry copy up to 3 times
            let mut last_error = None;
            for attempt in 0..3 {
                match fs::copy(&src_path, &dst_path) {
                    Ok(_) => {
                        last_error = None;
                        break;
                    }
                    Err(e) => {
                        last_error = Some(e);
                        if attempt < 2 {
                            std::thread::sleep(std::time::Duration::from_millis(200));
                        }
                    }
                }
            }
            
            if let Some(e) = last_error {
                return Err(format!("Failed to copy {:?}: {}", src_path, e));
            }
        }
    }
    
    Ok(())
}

// ===== Main =====

fn main() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            detect_macropad,
            load_colors,
            save_colors,
            load_local_colors,
            save_local_colors,
            validate_macro,
            list_macroses,
            save_macro_to_library,
            delete_macro_from_library,
            list_profiles,
            save_profile,
            create_profile,
            delete_profile,
            get_current_profile,
            set_current_profile,
            find_macropad_devices,
            transfer_to_device,
            transfer_python_files,
            transfer_data_files,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
