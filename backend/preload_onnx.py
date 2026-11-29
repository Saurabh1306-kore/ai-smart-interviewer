from huggingface_hub import hf_hub_download
import json
from backend.config import MODEL_CONFIG_PATH
model = json.loads(MODEL_CONFIG_PATH.read_text(encoding="utf-8"))["embedding_model"]
repo = model if "/" in model else "sentence-transformers/" + model
for filename in ("tokenizer.json", "onnx/model.onnx"):
    print(hf_hub_download(repo, filename))
