"""
Quick Install Script for Knowledge Base Feature
Run this after adding OPENAI_API_KEY to .env file
"""

import subprocess
import sys
import os

def install_package(package):
    """Install a package using pip."""
    print(f"Installing {package}...")
    subprocess.check_call([sys.executable, "-m", "pip", "install", package])

def main():
    print("=" * 60)
    print("Installing Knowledge Base Dependencies")
    print("=" * 60)
    
    # List of packages needed for knowledge base
    packages = [
        "pdfplumber==0.10.3",
        "python-docx==1.1.0",
        "pypdf2==3.0.1",
        "chromadb==0.4.22",
        "openai>=1.10.0"
    ]
    
    for package in packages:
        try:
            install_package(package)
            print(f"✅ {package} installed successfully")
        except Exception as e:
            print(f"❌ Error installing {package}: {e}")
            sys.exit(1)
    
    print("\n" + "=" * 60)
    print("✅ All Knowledge Base dependencies installed!")
    print("=" * 60)
    
    # Check if OPENAI_API_KEY is set
    print("\n🔍 Checking environment configuration...")
    
    if not os.getenv('OPENAI_API_KEY'):
        print("\n⚠️  WARNING: OPENAI_API_KEY not found in environment")
        print("\nPlease add to your .env file:")
        print("OPENAI_API_KEY=sk-your-key-here")
    else:
        print("✅ OPENAI_API_KEY found")
    
    # Test imports
    print("\n🧪 Testing imports...")
    try:
        import pdfplumber
        import docx
        import chromadb
        import openai
        print("✅ All imports successful!")
    except Exception as e:
        print(f"❌ Import error: {e}")
        sys.exit(1)
    
    print("\n" + "=" * 60)
    print("🎉 Setup complete! You can now use Knowledge Base features.")
    print("=" * 60)
    
    print("\nNext steps:")
    print("1. Start API server: cd local_setup\\telephony_server && python twilio_business_api_server.py")
    print("2. Upload documents via dashboard: http://localhost:3000/knowledge")
    print("3. Or test via API: curl -X POST http://localhost:8001/business/{id}/documents/upload")
    print("\nSee KNOWLEDGE_BASE_FEATURE.md for detailed instructions.")

if __name__ == "__main__":
    main()
