# Build the multilingual Help documentation using Sphinx.
FROM python:3.11-slim AS builder

WORKDIR /docs

# Install the existing documentation dependencies.
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy the Help documentation and configuration.
COPY . .

# Build English, French and Portuguese documentation.
RUN sphinx-build -E -a -b html . _build/html \
    && sphinx-build -E -a -b html -D language=fr . _build/html/fr \
    && sphinx-build -E -a -b html -D language=pt . _build/html/pt

# Serve the generated documentation using Nginx.
FROM nginx:stable-alpine AS deploy

COPY --from=builder /docs/_build/html/ /usr/share/nginx/html/

EXPOSE 80
