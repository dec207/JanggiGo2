# 🛠️ 안드로이드 빌드 가이드 (Windows/PowerShell)

이 문서는 본 프로젝트(장기 AI 게임)의 안드로이드 APK 빌드 환경 설정 및 실행 절차를 설명합니다.
특히, 빌드 완료 후 생성된 APK 파일을 **바탕화면(Desktop)**으로 자동 복사하도록 설정되어 있습니다.

## 1. 필수 요구 사항 (Prerequisites)

### ☕ Java (JDK) 설치
안드로이드 빌드를 위해 **Java 21 (JDK)**이 필요합니다.
*   **설치 도구:** Windows Package Manager (winget)
*   **설치 명령어:**
    ```powershell
    winget install Microsoft.OpenJDK.21 --accept-source-agreements --accept-package-agreements
    ```
*   **설치 경로:** `C:\Program Files\Microsoft\jdk-21.0.10.7-hotspot`

### 📱 Android SDK 설치
*   **기본 경로:** `C:\Users\dec207\AppData\Local\Android\Sdk`

---

## 2. 환경 변수 설정 (Environment Variables)

빌드 세션마다 다음 명령어를 입력하거나 시스템 환경 변수에 등록해야 합니다.

```powershell
$env:JAVA_HOME = "C:\Program Files\Microsoft\jdk-21.0.10.7-hotspot"
$env:ANDROID_HOME = "C:\Users\dec207\AppData\Local\Android\Sdk"
$env:Path = "$env:JAVA_HOME\bin;" + $env:Path
```

---

## 3. 원클릭 빌드 및 바탕화면 복사 (Build & Deploy)

아래 명령어를 복사하여 파워쉘에 붙여넣으면 **빌드부터 바탕화면 복사까지** 한 번에 진행됩니다.

```powershell
# 1. 환경 변수 설정
$env:JAVA_HOME = "C:\Program Files\Microsoft\jdk-21.0.10.7-hotspot"
$env:ANDROID_HOME = "C:\Users\dec207\AppData\Local\Android\Sdk"
$env:Path = "$env:JAVA_HOME\bin;" + $env:Path

# 2. 안드로이드 빌드 실행 (Debug APK)
cd android
./gradlew.bat assembleDebug
cd ..

# 3. 바탕화면으로 APK 복사 (기존 파일 덮어쓰기)
$desktopPath = [System.IO.Path]::Combine($env:USERPROFILE, "Desktop")
$apkSource = "android/app/build/outputs/apk/debug/app-debug.apk"
$apkDestination = Join-Path $desktopPath "JanggiGo2-debug.apk"

if (Test-Path $apkSource) {
    Copy-Item -Path $apkSource -Destination $apkDestination -Force
    Write-Host "✅ 빌드 성공! APK가 바탕화면에 복사되었습니다: $apkDestination" -ForegroundColor Green
} else {
    Write-Host "❌ 빌드 실패: APK 파일을 찾을 수 없습니다." -ForegroundColor Red
}
```

---

## 4. 결과물 확인
*   **바탕화면 파일명:** `JanggiGo2-debug.apk`
*   **기존 파일:** 빌드할 때마다 바탕화면의 파일은 최신 버전으로 교체(Overwrite)됩니다.

---

## ⚠️ 주의 사항
*   **실행 권한:** 파워쉘에서 스크립트 실행이 제한된 경우 `Set-ExecutionPolicy RemoteSigned -Scope CurrentUser` 명령어를 먼저 실행하세요.
*   **Java 버전:** 반드시 **Java 21** 이상을 사용해야 합니다. (Java 17 사용 시 빌드 오류 발생 가능)
