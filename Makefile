.PHONY: up down logs pull-models clean

up:
	docker compose up --build -d
	@echo ""
	@echo "App running at http://localhost:5173"
	@echo "Run 'make pull-models' to download Ollama models."

down:
	docker compose down

logs:
	docker compose logs -f

pull-models:
	@echo "Pulling Ollama models — this will take a few minutes..."
	docker compose exec ollama ollama pull gemma4:e2b
	docker compose exec ollama ollama pull nomic-embed-text
	docker compose exec ollama ollama pull all-minilm
	docker compose exec ollama ollama pull mxbai-embed-large
	docker compose exec ollama ollama pull bge-m3
	@echo "Done. Refresh the app to see installed models."

clean:
	docker compose down -v
