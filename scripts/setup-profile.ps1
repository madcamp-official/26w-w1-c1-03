$ErrorActionPreference = "Stop"
$dir = Join-Path $PSScriptRoot "../.snowlog-ai"
New-Item -ItemType Directory -Force $dir | Out-Null
if (!(Test-Path "$dir/lite/Scripts/python.exe")) {
    python -m venv "$dir/lite"
    if ($LASTEXITCODE) { throw "Python 3.12 is required" }
}
if(!(Test-Path "$dir/lite/Scripts/pip.exe")){ & "$dir/lite/Scripts/python.exe" -m ensurepip --upgrade }
& "$dir/lite/Scripts/python.exe" -m pip install ai-edge-litert==2.5.1 numpy==2.6.0 onnxruntime==1.32.0
if ($LASTEXITCODE) { throw "Python package installation failed" }
function Get-StyleModel($name,$hash,$url) {
    $file = Join-Path $dir $name
    if (!(Test-Path $file)) {
        curl.exe -fsSL --retry 2 -o "$file.part" $url
        if ($LASTEXITCODE -or (Get-FileHash "$file.part").Hash -ne $hash) { throw "Download failed: $name" }
        Move-Item -LiteralPath "$file.part" -Destination $file
    }
    if ((Get-FileHash $file).Hash -ne $hash) { throw "Invalid file: $file" }
}
$base="https://storage.googleapis.com/download.tensorflow.org/models/tflite/task_library/style_transfer/android/magenta_arbitrary-image-stylization-v1-256_int8"
Get-StyleModel "int8-prediction.tflite" "AF6AD4B2E7AEBA0675F32636082AB915CED5375229A3F8AFF7E714C6213F5ED2" "${base}_prediction_1.tflite"
Get-StyleModel "int8-transfer.tflite" "7A1550643CF034A4D813C0AA276976CD15DA4141B4F1EC3631DB1D0D9C8E2CD1" "${base}_transfer_1.tflite"

Get-StyleModel "u2netp.onnx" "309C8469258DDA742793DCE0EBEA8E6DD393174F89934733ECC8B14C76F4DDD8" "https://github.com/danielgatis/rembg/releases/download/v0.0.0/u2netp.onnx"
