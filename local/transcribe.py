"""Offline Chinese diary transcription. The user supplies an installed model."""
import argparse
import os
from pathlib import Path
import subprocess
import sys

os.environ['HF_HUB_OFFLINE'] = '1'
import numpy as np
from faster_whisper import WhisperModel

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('recording', type=Path)
parser.add_argument('--model', default='small', help='local model directory or cached name')
args = parser.parse_args()
if not args.recording.is_file():
    parser.error('Expected a local audio file')
sys.stdout.reconfigure(encoding='utf-8')
model = WhisperModel(args.model, device='cpu', compute_type='int8', local_files_only=True, cpu_threads=4)
pcm = subprocess.check_output(['ffmpeg', '-nostdin', '-v', 'error', '-protocol_whitelist', 'file,pipe',
                               '-i', str(args.recording.resolve()), '-vn', '-ac', '1', '-ar', '16000', '-f', 's16le', 'pipe:1'])
audio = np.frombuffer(pcm, dtype='<i2').astype(np.float32) / 32768
segments, _ = model.transcribe(audio, language='zh', vad_filter=True, condition_on_previous_text=False,
                               initial_prompt='以下是普通话日记，使用简体中文。')
found = False
for segment in segments:
    if segment.text.strip():
        found = True
        print(f'[{segment.start:.1f}-{segment.end:.1f}s] {segment.text.strip()}', flush=True)
if not found:
    raise SystemExit('未识别到语音，请核对录音。')
