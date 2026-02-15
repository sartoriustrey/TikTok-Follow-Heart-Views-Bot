import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
from datetime import datetime, timezone
import bcrypt
import os
from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent.parent / 'backend'
load_dotenv(ROOT_DIR / '.env')

async def seed_ts_account():
    mongo_url = os.environ['MONGO_URL']
    client = AsyncIOMotorClient(mongo_url)
    db = client[os.environ['DB_NAME']]
    
    email = "trey@socialapp.com"
    password = "TreySocial2026!"
    
    existing = await db.users.find_one({"email": email})
    if existing:
        print(f"⚠️  Account already exists for {email}")
        print(f"📧 Email: {email}")
        print(f"🔑 Password: {password}")
        return
    
    hashed_password = bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt())
    
    user_doc = {
        "user_id": "user_ts_verified",
        "email": email,
        "name": "Trey Sartorius",
        "username": "TS",
        "password": hashed_password.decode('utf-8'),
        "picture": None,
        "bio": "",
        "follower_count": 1000000,
        "following_count": 0,
        "total_likes": 0,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "verified": True
    }
    
    await db.users.insert_one(user_doc)
    
    print("✅ TS Account Created Successfully!")
    print("=" * 50)
    print(f"📧 Email: {email}")
    print(f"🔑 Password: {password}")
    print(f"👤 Username: TS")
    print(f"📊 Followers: 1,000,000")
    print(f"✨ Status: Verified")
    print("=" * 50)
    print("\n🎉 You can now login with these credentials!")
    
    client.close()

if __name__ == "__main__":
    asyncio.run(seed_ts_account())
