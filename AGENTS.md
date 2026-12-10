# AGENTS.md

Repository: `ai-agent-workflows-tools`

## Purpose
Reusable AI agent harnesses, Douyin content workflow scripts, data-quality checks, migration helpers, and knowledge-base automation tools.

## Directory Map
- `ai-knowledge-scripts/` (22 files)
- `migration-helpers/` (102 files)
- `business-agent-templates/` (8 files)
- `deepseek-harness/` (7 files)
- `douyin-workflow/` (151 files)
- `gx-data-quality/` (14 files)
- `openmotion-obj-preview/` (1 files)

## Guidelines for AI Agents
1. **Environment Variables**: Read required keys from `.env.example`. Never hardcode secrets, tokens, IP addresses, or personal emails in committed code.
2. **Modular Invocation**: Inspect each module's `README.md`, `package.json`, `requirements.txt`, or main entry script before executing.
3. **Sanitization Boundary**: This repo contains source code, schemas, templates, and documentation only. Large media, 3D CAD assets, and business data files live outside Git.
