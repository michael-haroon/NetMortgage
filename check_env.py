import sys

try:
    import pandas as pd
    print("✅ Pandas is installed!")
    print(f"📦 Pandas version: {pd.__version__}")
except ImportError:
    print("❌ Pandas is NOT installed in this environment.")

print(f"🐍 Python executable: {sys.executable}")