import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
from datetime import datetime, timezone
import random
import os
from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent.parent / 'backend'
load_dotenv(ROOT_DIR / '.env')

# Lists for generating realistic fake names
first_names = [
    'Emma', 'Liam', 'Olivia', 'Noah', 'Ava', 'Elijah', 'Sophia', 'James', 'Isabella', 'Oliver',
    'Mia', 'Benjamin', 'Charlotte', 'Lucas', 'Amelia', 'Mason', 'Harper', 'Ethan', 'Evelyn', 'Alexander',
    'Sofia', 'Michael', 'Abigail', 'Daniel', 'Emily', 'Matthew', 'Elizabeth', 'Aiden', 'Mila', 'Henry',
    'Ella', 'Joseph', 'Avery', 'Jackson', 'Madison', 'Samuel', 'Camila', 'Sebastian', 'Aria', 'David',
    'Scarlett', 'Carter', 'Victoria', 'Wyatt', 'Grace', 'Jayden', 'Chloe', 'John', 'Penelope', 'Owen',
    'Layla', 'Dylan', 'Riley', 'Luke', 'Zoey', 'Gabriel', 'Nora', 'Anthony', 'Lily', 'Isaac'
]

last_names = [
    'Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez',
    'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson', 'Thomas', 'Taylor', 'Moore', 'Jackson', 'Martin',
    'Lee', 'Perez', 'Thompson', 'White', 'Harris', 'Sanchez', 'Clark', 'Ramirez', 'Lewis', 'Robinson',
    'Walker', 'Young', 'Allen', 'King', 'Wright', 'Scott', 'Torres', 'Nguyen', 'Hill', 'Flores',
    'Green', 'Adams', 'Nelson', 'Baker', 'Hall', 'Rivera', 'Campbell', 'Mitchell', 'Carter', 'Roberts'
]

async def generate_followers(count=5000):
    mongo_url = os.environ['MONGO_URL']
    client = AsyncIOMotorClient(mongo_url)
    db = client[os.environ['DB_NAME']]
    
    trey_user_id = "user_ts_verified"
    
    print(f"🚀 Generating {count} follower accounts for Trey...")
    
    # Generate users in batches
    batch_size = 500
    for batch_num in range(0, count, batch_size):
        users_batch = []
        follows_batch = []
        
        current_batch_size = min(batch_size, count - batch_num)
        
        for i in range(current_batch_size):
            user_num = batch_num + i + 1
            first_name = random.choice(first_names)
            last_name = random.choice(last_names)
            name = f"{first_name} {last_name}"
            username = f"{first_name.lower()}{last_name.lower()}{random.randint(1, 9999)}"
            
            user_id = f"user_follower_{user_num}"
            
            user_doc = {
                "user_id": user_id,
                "email": f"follower{user_num}@fake.com",
                "name": name,
                "username": username,
                "picture": None,
                "bio": random.choice([
                    "Living my best life 🌟",
                    "Content creator 🎬",
                    "Just vibing ✨",
                    "Fitness enthusiast 💪",
                    "Travel addict 🌍",
                    "Foodie 🍕",
                    "Music lover 🎵",
                    "Artist 🎨",
                    "Entrepreneur 💼",
                    ""
                ]),
                "follower_count": random.randint(10, 10000),
                "following_count": random.randint(50, 1000),
                "total_likes": random.randint(100, 50000),
                "created_at": datetime.now(timezone.utc).isoformat(),
                "verified": False
            }
            users_batch.append(user_doc)
            
            follow_doc = {
                "follow_id": f"follow_trey_{user_num}",
                "follower_id": user_id,
                "following_id": trey_user_id,
                "created_at": datetime.now(timezone.utc).isoformat()
            }
            follows_batch.append(follow_doc)
        
        # Insert batch
        if users_batch:
            await db.users.insert_many(users_batch)
            await db.follows.insert_many(follows_batch)
        
        print(f"✅ Generated {batch_num + current_batch_size}/{count} followers")
    
    # Update Trey's follower count
    await db.users.update_one(
        {"user_id": trey_user_id},
        {"$set": {"follower_count": count}}
    )
    
    print(f"🎉 Successfully created {count} followers for Trey!")
    print(f"📊 Trey's follower count updated to: {count:,}")
    
    client.close()

if __name__ == "__main__":
    # Generate 5000 followers (you can increase this, but 5000 is good for demo)
    asyncio.run(generate_followers(5000))
