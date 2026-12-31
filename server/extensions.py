from flask_cors import CORS
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
from flask_migrate import Migrate
from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()
migrate = Migrate()
cors = CORS()
# No storage_uri here on purpose: Flask-Limiter resolves it as
# `constructor or config`, so passing one would silently override
# RATELIMIT_STORAGE_URI and leave the app counting in process memory.
limiter = Limiter(
    key_func=get_remote_address,
    # One phone network can put many people behind one address, so these are generous.
    # Sign-in, resets and imports have their own, much lower limits.
    default_limits=["5000 per day", "600 per hour"],
)
