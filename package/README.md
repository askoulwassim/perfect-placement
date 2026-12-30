# Perfect Placement

Runs your job search from the AI assistant you already use, on your own computer. It finds roles that fit you, scores them against your profile, checks that postings are still open, and drafts your resume and answers. Your profile, roles and drafts stay in `~/.perfect-placement`. It never submits an application and never sends an email: you do both.

Needs Node.js 22 or newer.

- **Claude Code, ChatGPT desktop or Codex:** install this folder as a plugin, then ask "Where does my job search stand?".
- **goose, with any model, including one on your computer:** `goose run --recipe goose/recipe.json --params request="Where does my job search stand?"`. goose uses the model it is set up with; add `--provider ollama --model <model>` to choose one. This recipe offers the 7 everyday tools instead of all 69, because small models choose badly from a long list.

Your assistant's model reads your profile and the postings you work on. With a model on your computer, that stays on your computer.
