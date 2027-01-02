# lama-6bit.onnx.gz

사람을 지운 자리를 자연스럽게 채우는 모델입니다.

- 원본: [LaMa](https://github.com/advimman/lama) big-lama (Apache License 2.0, [LICENSE-lama.txt](LICENSE-lama.txt))
- 바꾼 점: 브라우저에서 돌도록 ONNX(opset 17)로 옮기면서 FFT를 행렬곱으로 바꾸고, 배치 정규화를 합성곱에 합치고, 가운데 잔차 블록의 가중치를 6비트로, 나머지를 fp16으로 줄인 뒤 gzip으로 압축했습니다. 208MB가 37MB가 됐습니다.
- 쓰는 곳: [src/ui/lama.worker.js](../../src/ui/lama.worker.js), [src/lib/lama.mjs](../../src/lib/lama.mjs)

파일은 브라우저에 1년 동안 저장되므로, 모델을 바꿀 때는 파일 이름도 바꿔 주세요.
