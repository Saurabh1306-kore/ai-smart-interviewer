from urllib.parse import urlsplit, parse_qs


def resolve_database_url(value, path, environment):
    if not value or not value.strip():
        if environment == "production":
            raise RuntimeError("Production requires a persistent DATABASE_URL")
        return f"sqlite:///{path.as_posix()}"
    value = value.strip()
    for prefix in ("postgres://", "postgresql://"):
        if value.startswith(prefix):
            value = "postgresql+psycopg://" + value[len(prefix):]
            break
    parsed = urlsplit(value)
    if parsed.scheme != "postgresql+psycopg" or not parsed.hostname or not parsed.path.strip("/"):
        raise ValueError("Expected a PostgreSQL database URL")
    if parse_qs(parsed.query).get("sslmode") not in (["require"], ["verify-ca"], ["verify-full"]):
        raise ValueError("PostgreSQL requires sslmode=require or stronger")
    return value
