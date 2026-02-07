---
name: antigravity-image
description: 使用 Antigravity 代理的 Gemini 模型生成和编辑图片
---

# Antigravity Image Generation Skill

通过 Antigravity 反向代理使用 Gemini 模型生成和编辑图片。

## 配置信息

- **API Endpoint**：`http://127.0.0.1:8045`
- **API Key**：`sk-3a6035c2534d431c92991d604e9077b9`
- **模型**：`gemini-3-pro-image`

## ⚠️ 重要规则

**每次生图或改图必须生成 4 张图片！**（并行生成）

## 安装依赖

```bash
pip3 install google-generativeai Pillow
```

## 生成图片（并行）

```python
import google.generativeai as genai
from pathlib import Path
import base64
import concurrent.futures

genai.configure(
    api_key="sk-3a6035c2534d431c92991d604e9077b9",
    transport='rest',
    client_options={'api_endpoint': 'http://127.0.0.1:8045'}
)

model = genai.GenerativeModel('gemini-3-pro-image')
prompt = "你的提示词"

def generate_one(i):
    response = model.generate_content(prompt)
    for part in response.parts:
        if hasattr(part, 'inline_data') and part.inline_data.mime_type.startswith('image/'):
            path = f'/Users/achu/.openclaw/workspace/generated/image_{i}.png'
            Path(path).write_bytes(base64.b64decode(part.inline_data.data))
            return f"已保存: {path}"
    return f"第{i}张无图片"

with concurrent.futures.ThreadPoolExecutor(max_workers=4) as executor:
    futures = {executor.submit(generate_one, i): i for i in range(1, 5)}
    for future in concurrent.futures.as_completed(futures):
        print(future.result())

print("全部完成")
```

## 编辑图片（并行）

```python
import google.generativeai as genai
from PIL import Image
from pathlib import Path
import base64
import concurrent.futures

genai.configure(
    api_key="sk-3a6035c2534d431c92991d604e9077b9",
    transport='rest',
    client_options={'api_endpoint': 'http://127.0.0.1:8045'}
)

model = genai.GenerativeModel('gemini-3-pro-image')
image = Image.open('/path/to/input.png')
prompt = "你的修改指令"

def generate_one(i):
    response = model.generate_content([prompt, image])
    for part in response.parts:
        if hasattr(part, 'inline_data') and part.inline_data.mime_type.startswith('image/'):
            path = f'/Users/achu/.openclaw/workspace/generated/edited_{i}.png'
            Path(path).write_bytes(base64.b64decode(part.inline_data.data))
            return f"已保存: {path}"
    return f"第{i}张无图片"

with concurrent.futures.ThreadPoolExecutor(max_workers=4) as executor:
    futures = {executor.submit(generate_one, i): i for i in range(1, 5)}
    for future in concurrent.futures.as_completed(futures):
        print(future.result())

print("全部完成")
```

## 输出目录

`/Users/achu/.openclaw/workspace/generated/`

## 发送给张总

```
message(action="send", target="oc_3702462f258fc799ebbac8be6d1e49fc", media="/path/to/image.png")
```

## 注意事项

1. 4 张图并行生成，速度快
2. 如遇 429 限流，等 35 秒后重试
3. 生成后立即发送给张总
