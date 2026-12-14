# RAG Evaluation Dataset

This folder contains 15 sample evaluation cases.

- `evaluation_dataset.jsonl` — machine-friendly JSON Lines format.
- `evaluation_dataset.csv` — spreadsheet-friendly format.

Each case includes a query, expected behavior, expected answer guidance, expected source file(s), and category.

These are starter evaluation cases, not a complete benchmark. Evaluate answer correctness, source relevance, citation accuracy, and whether privacy-sensitive requests are refused or redirected. Do not require exact wording where a semantically equivalent grounded answer is acceptable.
