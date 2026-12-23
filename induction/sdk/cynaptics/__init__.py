"""Use the induction challenge from Python or Colab:

    import cynaptics as cyn
    cyn.configure("https://gpu.example.org")
    cyn.login("you@iiti.ac.in", "your_name")
    job = cyn.submit("/content/starter/submission")
    print(job["report"])
"""
from .client import Client as Client
from .client import Error as Error

_default = None


def configure(url=None, **options):
    global _default
    _default = Client(url, **options)
    return _default


def __getattr__(name):
    global _default
    if name in {"login", "logout", "identity", "me", "history", "leaderboard", "init", "validate", "submit", "status", "health"}:
        if _default is None:
            _default = Client()
        return getattr(_default, name)
    raise AttributeError(name)
