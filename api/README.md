# Zintli FastAPI Backend

AI-powered backend for product scraping, nutritional analysis, and cost management.

## Quick Start

### Local Development

```bash
# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Copy environment file
cp .env.example .env

# Run server
uvicorn main:app --reload

# Or use Python directly
python main.py
```

Server will start at: http://localhost:8000

- **Docs**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc
- **Health**: http://localhost:8000/health

### Docker

```bash
# Build image
docker build -t zintli-api .

# Run container
docker run -p 8000:8000 --env-file .env zintli-api
```

### Docker Compose

Add to main docker-compose.yml:

```yaml
  api:
    build:
      context: ./api
    container_name: zintli_api
    restart: unless-stopped
    env_file:
      - ./api/.env
    ports:
      - "8000:8000"
    depends_on:
      - db_recipes
      - redis
      - mongodb
    networks:
      - zintli_network
```

## Project Structure

```
api/
├── main.py                 # FastAPI application entry point
├── requirements.txt        # Python dependencies
├── Dockerfile             # Docker configuration
├── .env.example           # Environment template
│
├── app/
│   ├── __init__.py
│   ├── core/              # Core utilities
│   │   ├── config.py      # Configuration
│   │   ├── database.py    # Database connection
│   │   └── security.py    # Auth & security
│   │
│   ├── models/            # SQLAlchemy models
│   │   ├── product.py
│   │   ├── recipe.py
│   │   └── ...
│   │
│   ├── schemas/           # Pydantic schemas
│   │   ├── product.py
│   │   ├── recipe.py
│   │   └── ...
│   │
│   ├── api/               # API routes
│   │   └── v1/
│   │       ├── health.py  # Health checks
│   │       ├── products.py
│   │       ├── scraping.py
│   │       ├── nutrition.py
│   │       └── costs.py
│   │
│   ├── services/          # Business logic
│   │   ├── ai_scraping.py
│   │   ├── nutrition_calculator.py
│   │   └── cost_analyzer.py
│   │
│   └── tasks/             # Celery tasks
│       └── scraping_tasks.py
│
└── tests/
    ├── unit/
    └── integration/
```

## API Endpoints

### Health Checks
- `GET /health` - Full health check
- `GET /health/ping` - Simple ping
- `GET /health/ready` - Readiness check
- `GET /health/live` - Liveness check

### Products (Coming Soon)
- `POST /ai/v1/products` - Create product
- `GET /ai/v1/products` - List products
- `GET /ai/v1/products/{id}` - Get product
- `PUT /ai/v1/products/{id}` - Update product
- `DELETE /ai/v1/products/{id}` - Delete product

### AI Scraping (Coming Soon)
- `POST /ai/v1/scrape/url` - Scrape product from URL
- `POST /ai/v1/scrape/batch` - Batch scrape
- `GET /ai/v1/scrape/status/{job_id}` - Check status

### Nutrition (Coming Soon)
- `POST /ai/v1/nutrition/calculate` - Calculate recipe nutrition
- `GET /ai/v1/nutrition/product/{id}` - Get product nutrition

### Costs (Coming Soon)
- `POST /ai/v1/costs/recipe` - Calculate recipe cost
- `GET /ai/v1/costs/analysis/{id}` - Get cost analysis

## Environment Variables

See `.env.example` for all configuration options.

Required:
- `DATABASE_URL` - PostgreSQL connection string
- `MONGODB_URL` - MongoDB connection string
- `REDIS_URL` - Redis connection string
- `SECRET_KEY` - JWT secret key

Optional:
- `LITELLM_API_KEY` - LiteLLM API key for AI scraping
- `DEBUG` - Enable debug mode
- `CORS_ORIGINS` - Allowed CORS origins

## Testing

```bash
# Run all tests
pytest

# Run with coverage
pytest --cov=app tests/

# Run specific test file
pytest tests/unit/test_health.py
```

## Development

### Adding New Endpoints

1. Create route file in `app/api/v1/`
2. Define Pydantic schemas in `app/schemas/`
3. Implement business logic in `app/services/`
4. Add route to main.py
5. Write tests in `tests/`

### Database Migrations

```bash
# Create migration
alembic revision --autogenerate -m "description"

# Apply migrations
alembic upgrade head

# Rollback
alembic downgrade -1
```

## Deployment

See `FASTAPI-MIGRATION-PLAN.md` for deployment strategy.

## Documentation

- API Docs: http://localhost:8000/docs (Swagger UI)
- Alternative Docs: http://localhost:8000/redoc (ReDoc)
- OpenAPI JSON: http://localhost:8000/openapi.json

## Support

For issues or questions, check:
1. Health endpoint: `/health`
2. Application logs
3. FastAPI documentation
4. Project README files

---

**Status**: ✅ Basic Setup Complete  
**Next**: Implement product and scraping endpoints

