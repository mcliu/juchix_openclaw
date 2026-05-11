#!/usr/bin/env python3
"""Extract text from docx and PDF files for Germany company registration info"""
import sys, zipfile, xml.etree.ElementTree as ET

def extract_docx_text(path):
    with zipfile.ZipFile(path, 'r') as z:
        with z.open('word/document.xml') as f:
            tree = ET.parse(f)
            root = tree.getroot()
            ns = {'w': 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'}
            paragraphs = root.findall('.//w:p', ns)
            result = []
            for p in paragraphs:
                texts = p.findall('.//w:t', ns)
                line = ''.join(t.text for t in texts if t.text)
                if line.strip():
                    result.append(line)
            return '\n'.join(result)

files = [
    '/www/openworker/.openclaw/skills/rag-skill-github/knowledge/Corp Knowledge/中国香港工商简介.docx',
    '/www/openworker/.openclaw/skills/rag-skill-github/knowledge/Corp Knowledge/巨齿象工商类目信息.docx',
    '/www/openworker/.openclaw/skills/rag-skill-github/knowledge/Corp Knowledge/海外工商基础培训.docx'
]

for f in files:
    print('=== ' + f.split('/')[-1] + ' ===')
    try:
        text = extract_docx_text(f)
        # Filter for Germany-related content
        lines = text.split('\n')
        germany_lines = []
        capture = False
        for line in lines:
            if '德国' in line or '德企' in line or 'Germany' in line.lower() or 'GmbH' in line:
                capture = True
            if capture:
                germany_lines.append(line)
            if capture and (line.strip() == '' or line.startswith('===')):
                if len(germany_lines) > 1:
                    capture = False
        if germany_lines:
            print('\n'.join(germany_lines))
        else:
            print('No Germany-related content found in this file')
            # Print all content for reference
            print('--- Full content ---')
            print(text[:5000])
    except Exception as e:
        print(f'Error: {e}')
    print()
