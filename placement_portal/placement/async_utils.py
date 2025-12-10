# placement/async_utils.py
import threading

def fire_and_forget(fn, *args, **kwargs):
    t = threading.Thread(target=fn, args=args, kwargs=kwargs, daemon=True)
    t.start()
