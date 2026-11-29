import os
import threading
import numpy as np

class ONNXEmbedding:
    def __init__(self, model):
        import onnxruntime as ort
        from huggingface_hub import hf_hub_download
        from tokenizers import Tokenizer
        repo = model if "/" in model else "sentence-transformers/" + model
        self.tokenizer = Tokenizer.from_file(hf_hub_download(repo, "tokenizer.json"))
        self.tokenizer.enable_truncation(max_length=256)
        self.tokenizer.enable_padding()
        options = ort.SessionOptions()
        options.intra_op_num_threads = 1
        options.inter_op_num_threads = 1
        options.enable_cpu_mem_arena = False
        options.enable_mem_pattern = False
        self.session = ort.InferenceSession(hf_hub_download(repo, "onnx/model.onnx"), sess_options=options, providers=["CPUExecutionProvider"])
        self.lock = threading.Lock()

    def encode(self, texts, normalize_embeddings=True):
        with self.lock:
            encoded = self.tokenizer.encode_batch(texts)
            inputs = {name: np.asarray([getattr(x, attr) for x in encoded], dtype=np.int64) for name, attr in [("input_ids", "ids"), ("attention_mask", "attention_mask"), ("token_type_ids", "type_ids")]}
            inputs = {k: inputs[k] for k in [x.name for x in self.session.get_inputs()]}
            output = self.session.run(None, inputs)[0]
            mask = inputs["attention_mask"][..., None].astype(np.float32)
            result = (output * mask).sum(axis=1) / np.maximum(mask.sum(axis=1), 1e-9)
            if normalize_embeddings:
                result /= np.maximum(np.linalg.norm(result, axis=1, keepdims=True), 1e-12)
            return result

def create_embedding_model(model):
    runtime = os.getenv("EMBEDDING_RUNTIME", "pytorch").lower()
    if runtime == "onnx":
        return ONNXEmbedding(model)
    if runtime == "pytorch":
        from sentence_transformers import SentenceTransformer
        return SentenceTransformer(model, device="cpu")
    raise ValueError("Unsupported EMBEDDING_RUNTIME: " + runtime)
