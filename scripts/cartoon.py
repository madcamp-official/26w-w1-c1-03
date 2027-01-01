"""Snowlog CPU style transfer. Binary stdin and stdout contain RGB pixels only."""
from pathlib import Path
import sys
import numpy as np
from ai_edge_litert.interpreter import Interpreter

root = Path(sys.argv[1])
strength = int(sys.argv[2]) / 100
pixels = np.frombuffer(sys.stdin.buffer.read(), dtype=np.uint8)
size = 384 * 384 * 3
content = pixels[:size].reshape(1, 384, 384, 3).astype(np.float32) / 255
references = pixels[size:].reshape(6, 256, 256, 3).astype(np.float32) / 255


def model(name):
    net = Interpreter(model_path=str(root / ("int8-" + name + ".tflite")), num_threads=4)
    net.allocate_tensors()
    return net


def run(net, *inputs):
    for spec, tensor in zip(net.get_input_details(), inputs, strict=True):
        net.set_tensor(spec["index"], tensor)
    net.invoke()
    return net.get_tensor(net.get_output_details()[0]["index"])


encoder = model("prediction")
# Average features, not the six images, so their subjects don't become a collage.
style = np.mean([run(encoder, ref[None]) for ref in references], axis=0)
drawing = run(model("transfer"), content, style)[0]
original = content[0]
# Preserve local contrast and add a thin ink edge at strong color transitions.
luma = original @ np.array([.299, .587, .114], dtype=np.float32)
dy, dx = np.gradient(luma)
edge = np.clip((np.hypot(dx, dy) - .045) * 3, 0, 1)[..., None]
# Constrain neural shadows on bright snow, especially near small facial features.
delta = np.clip(drawing - original, -.14, .25)
mixed = original + delta * strength
# A compact bilateral pass suppresses snow grain but keeps eyes and contours.
padded = np.pad(mixed, ((3, 3), (3, 3), (0, 0)), mode="reflect")
total = np.zeros_like(mixed)
weights = np.zeros_like(mixed[:, :, :1])
for y in (0, 2, 3, 4, 6):
    for x in (0, 2, 3, 4, 6):
        neighbor = padded[y:y+384, x:x+384]
        dist = np.sum((neighbor - mixed) ** 2, axis=2, keepdims=True)
        weight = np.exp(-dist * 32 - ((x-3)**2 + (y-3)**2) / 16)
        total += neighbor * weight
        weights += weight
mixed = total / weights
# Quantize luminance softly for illustrated color planes.
level = np.mean(mixed, axis=-1, keepdims=True)
mixed += (np.round(level * 12) / 12 - level) * strength
mixed = mixed * (1 - edge * .6 * strength)
mixed = mixed * (1 - .15 * strength) + np.array([.70, .86, 1.0]) * .15 * strength
sys.stdout.buffer.write(np.clip(mixed * 255 + .5, 0, 255).astype(np.uint8).tobytes())

def foreground():
    import onnxruntime as ort

    options = ort.SessionOptions()
    options.intra_op_num_threads = 4
    segmenter = ort.InferenceSession(
        str(root / "u2netp.onnx"), options, providers=["CPUExecutionProvider"]
    )
    idx = np.linspace(0, 383, 320).round().astype(int)
    small = original[idx[:, None], idx]
    rgb = small / max(float(small.max()), 1e-6)
    rgb = (rgb - [.485, .456, .406]) / [.229, .224, .225]
    tensor = rgb.transpose(2, 0, 1)[None].astype(np.float32)
    mask = segmenter.run(None, {segmenter.get_inputs()[0].name: tensor})[0][0, 0]
    alpha = np.clip((mask - .18) / .62, 0, 1)
    return (alpha * 255).astype(np.uint8).tobytes()

sys.stdout.buffer.write(foreground())
