import hashlib
import hmac
from functools import wraps

from flask import g, jsonify, session

from server.extensions import db
from server.models import User


def _password_stamp(user):
    return hashlib.sha256(user.password_hash.encode()).hexdigest()[:16]


def sign_in(user):
    session["user_id"] = user.id
    session["stamp"] = _password_stamp(user)
    session.permanent = True


def load_user():
    """A new password signs out every other phone. Whoever knew the old one is out too."""
    user_id = session.get("user_id")
    user = db.session.get(User, user_id) if user_id else None
    stamp = session.get("stamp")
    # Sessions from before stamps existed have none. They run out by themselves.
    if user and stamp and not hmac.compare_digest(stamp, _password_stamp(user)):
        session.clear()
        user = None
    g.current_user = user


def login_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        if g.current_user is None:
            return jsonify({"error": "Authentication required"}), 401
        return f(*args, **kwargs)
    return decorated


def admin_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        if g.current_user is None:
            return jsonify({"error": "Authentication required"}), 401
        if not g.current_user.is_admin():
            return jsonify({"error": "Admin access required"}), 403
        return f(*args, **kwargs)
    return decorated
