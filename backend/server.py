from fastapi import FastAPI, APIRouter, HTTPException, UploadFile, File, Form, Cookie, Response, Request
from fastapi.responses import StreamingResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorGridFSBucket
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import os
import logging
from pathlib import Path
import uuid
from datetime import datetime, timezone, timedelta
import socketio
import httpx
import io
import bcrypt
import random
import tempfile
import subprocess

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]
fs = AsyncIOMotorGridFSBucket(db)

sio = socketio.AsyncServer(
    async_mode='asgi',
    cors_allowed_origins='*',
    logger=False,
    engineio_logger=False
)

app = FastAPI()
api_router = APIRouter(prefix="/api")

# Models
class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    user_id: str
    email: str
    name: str
    username: Optional[str] = None
    picture: Optional[str] = None
    bio: Optional[str] = ""
    follower_count: int = 0
    following_count: int = 0
    total_likes: int = 0
    verified: bool = False
    created_at: str

class Video(BaseModel):
    model_config = ConfigDict(extra="ignore")
    video_id: str
    user_id: str
    user_name: str
    user_picture: Optional[str]
    description: str
    thumbnail: Optional[str]
    likes_count: int = 0
    comments_count: int = 0
    shares_count: int = 0
    reposts_count: int = 0
    is_liked: bool = False
    created_at: str

class Comment(BaseModel):
    model_config = ConfigDict(extra="ignore")
    comment_id: str
    video_id: str
    user_id: str
    user_name: str
    user_picture: Optional[str]
    text: str
    created_at: str

class LiveStream(BaseModel):
    model_config = ConfigDict(extra="ignore")
    stream_id: str
    user_id: str
    user_name: str
    user_picture: Optional[str]
    title: str
    is_live: bool
    viewer_count: int = 0
    started_at: str

class SessionData(BaseModel):
    id: str
    email: str
    name: str
    picture: str
    session_token: str

class RegisterInput(BaseModel):
    email: str
    password: str
    name: str

class LoginInput(BaseModel):
    email: str
    password: str

class Notification(BaseModel):
    model_config = ConfigDict(extra="ignore")
    notification_id: str
    user_id: str
    from_user_id: str
    from_user_name: str
    from_user_picture: Optional[str]
    type: str
    message: str
    reference_id: Optional[str] = None
    is_read: bool = False
    created_at: str

# Auth helper
async def get_current_user(request: Request, session_token: Optional[str] = Cookie(None)) -> User:
    token = session_token
    if not token:
        auth_header = request.headers.get('Authorization')
        if auth_header and auth_header.startswith('Bearer '):
            token = auth_header[7:]
    
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    session_doc = await db.user_sessions.find_one({"session_token": token}, {"_id": 0})
    if not session_doc:
        raise HTTPException(status_code=401, detail="Invalid session")
    
    expires_at = session_doc["expires_at"]
    if isinstance(expires_at, str):
        expires_at = datetime.fromisoformat(expires_at)
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at < datetime.now(timezone.utc):
        raise HTTPException(status_code=401, detail="Session expired")
    
    user_doc = await db.users.find_one({"user_id": session_doc["user_id"]}, {"_id": 0})
    if not user_doc:
        raise HTTPException(status_code=404, detail="User not found")
    
    return User(**user_doc)

# Auth endpoints
@api_router.post("/auth/session")
async def create_session(session_id: str, response: Response):
    async with httpx.AsyncClient() as client:
        try:
            resp = await client.get(
                "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
                headers={"X-Session-ID": session_id}
            )
            resp.raise_for_status()
            data = resp.json()
            session_data = SessionData(**data)
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Invalid session_id: {str(e)}")
    
    user_doc = await db.users.find_one({"email": session_data.email}, {"_id": 0})
    if not user_doc:
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        user_doc = {
            "user_id": user_id,
            "email": session_data.email,
            "name": session_data.name,
            "picture": session_data.picture,
            "bio": "",
            "follower_count": 0,
            "following_count": 0,
            "total_likes": 0,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.users.insert_one(user_doc)
    
    expires_at = datetime.now(timezone.utc) + timedelta(days=7)
    await db.user_sessions.insert_one({
        "user_id": user_doc["user_id"],
        "session_token": session_data.session_token,
        "expires_at": expires_at,
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    
    response.set_cookie(
        key="session_token",
        value=session_data.session_token,
        httponly=True,
        secure=True,
        samesite="none",
        max_age=7*24*60*60,
        path="/"
    )
    
    return {"user": User(**user_doc)}

@api_router.get("/auth/me")
async def get_me(request: Request, session_token: Optional[str] = Cookie(None)):
    user = await get_current_user(request, session_token)
    return user

@api_router.post("/auth/register")
async def register(input: RegisterInput, response: Response):
    existing = await db.users.find_one({"email": input.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    hashed_password = bcrypt.hashpw(input.password.encode('utf-8'), bcrypt.gensalt())
    
    user_id = f"user_{uuid.uuid4().hex[:12]}"
    user_doc = {
        "user_id": user_id,
        "email": input.email,
        "name": input.name,
        "password": hashed_password.decode('utf-8'),
        "picture": None,
        "bio": "",
        "follower_count": 0,
        "following_count": 0,
        "total_likes": 0,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(user_doc)
    
    session_token = f"session_{uuid.uuid4().hex}"
    expires_at = datetime.now(timezone.utc) + timedelta(days=7)
    await db.user_sessions.insert_one({
        "user_id": user_id,
        "session_token": session_token,
        "expires_at": expires_at,
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    
    response.set_cookie(
        key="session_token",
        value=session_token,
        httponly=True,
        secure=True,
        samesite="none",
        max_age=7*24*60*60,
        path="/"
    )
    
    user_doc.pop("password")
    return {"user": User(**user_doc)}

@api_router.post("/auth/login")
async def login(input: LoginInput, response: Response):
    user_doc = await db.users.find_one({"email": input.email}, {"_id": 0})
    if not user_doc or "password" not in user_doc:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not bcrypt.checkpw(input.password.encode('utf-8'), user_doc["password"].encode('utf-8')):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    session_token = f"session_{uuid.uuid4().hex}"
    expires_at = datetime.now(timezone.utc) + timedelta(days=7)
    await db.user_sessions.insert_one({
        "user_id": user_doc["user_id"],
        "session_token": session_token,
        "expires_at": expires_at,
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    
    response.set_cookie(
        key="session_token",
        value=session_token,
        httponly=True,
        secure=True,
        samesite="none",
        max_age=7*24*60*60,
        path="/"
    )
    
    user_doc.pop("password")
    return {"user": User(**user_doc)}

@api_router.post("/auth/logout")
async def logout(request: Request, response: Response, session_token: Optional[str] = Cookie(None)):
    user = await get_current_user(request, session_token)
    await db.user_sessions.delete_one({"session_token": session_token})
    response.delete_cookie("session_token", path="/")
    return {"message": "Logged out"}

# Video endpoints
@api_router.post("/videos/upload")
async def upload_video(
    request: Request,
    video: UploadFile = File(...),
    description: str = Form(""),
    thumbnail: Optional[str] = Form(None),
    session_token: Optional[str] = Cookie(None)
):
    user = await get_current_user(request, session_token)
    
    video_content = await video.read()
    
    if len(video_content) == 0:
        raise HTTPException(status_code=400, detail="Empty video file")
    
    video_id = f"video_{uuid.uuid4().hex[:12]}"
    
    # Determine content type
    content_type = video.content_type or "video/mp4"
    if "webm" in content_type.lower():
        content_type = "video/mp4"
    
    # Upload directly to GridFS
    file_id = await fs.upload_from_stream(
        video_id,
        io.BytesIO(video_content),
        metadata={
            "content_type": content_type,
            "original_filename": video.filename,
            "size": len(video_content)
        }
    )
    
    video_doc = {
        "video_id": video_id,
        "user_id": user.user_id,
        "user_name": user.name,
        "user_picture": user.picture,
        "description": description,
        "file_id": str(file_id),
        "thumbnail": thumbnail,
        "likes_count": 0,
        "comments_count": 0,
        "shares_count": 0,
        "reposts_count": 0,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.videos.insert_one(video_doc)
    
    # Auto-generate engagement for Trey's videos
    if user.user_id == "user_ts_verified":
        follow_docs = await db.follows.find({"following_id": user.user_id}, {"_id": 0}).limit(5000).to_list(5000)
        follower_ids = [f["follower_id"] for f in follow_docs]
        
        if follower_ids:
            likes_batch = []
            for follower_id in follower_ids:
                likes_batch.append({
                    "like_id": f"like_{uuid.uuid4().hex[:12]}",
                    "video_id": video_id,
                    "user_id": follower_id,
                    "created_at": datetime.now(timezone.utc).isoformat()
                })
            
            if likes_batch:
                await db.likes.insert_many(likes_batch)
                await db.videos.update_one(
                    {"video_id": video_id},
                    {"$set": {"likes_count": len(likes_batch)}}
                )
                await db.users.update_one(
                    {"user_id": user.user_id},
                    {"$inc": {"total_likes": len(likes_batch)}}
                )
            
            sample_size = min(200, len(follower_ids))
            commenting_followers = random.sample(follower_ids, sample_size)
            
            comments_batch = []
            comment_texts = [
                "🔥🔥🔥", "This is amazing!", "Love this!", "Incredible content!",
                "You're the best!", "🙌", "Wow!", "Can't stop watching this",
                "So good!", "Yesss!", "This is fire!", "Keep it up!",
                "Obsessed with this", "Legend!", "💯", "Peak content"
            ]
            
            for follower_id in commenting_followers:
                follower_doc = await db.users.find_one({"user_id": follower_id}, {"_id": 0})
                if follower_doc:
                    comments_batch.append({
                        "comment_id": f"comment_{uuid.uuid4().hex[:12]}",
                        "video_id": video_id,
                        "user_id": follower_id,
                        "user_name": follower_doc["name"],
                        "user_picture": follower_doc.get("picture"),
                        "text": random.choice(comment_texts),
                        "created_at": datetime.now(timezone.utc).isoformat()
                    })
            
            if comments_batch:
                await db.comments.insert_many(comments_batch)
                await db.videos.update_one(
                    {"video_id": video_id},
                    {"$set": {"comments_count": len(comments_batch)}}
                )
    
    return {"video_id": video_id, "message": "Video uploaded successfully"}

@api_router.get("/videos/{video_id}/stream")
async def stream_video(video_id: str, request: Request):
    video_doc = await db.videos.find_one({"video_id": video_id}, {"_id": 0})
    if not video_doc:
        raise HTTPException(status_code=404, detail="Video not found")
    
    try:
        from bson import ObjectId
        grid_out = await fs.open_download_stream(ObjectId(video_doc["file_id"]))
        
        video_data = await grid_out.read()
        total_size = len(video_data)
        
        range_header = request.headers.get("range")
        
        if range_header:
            range_match = range_header.replace("bytes=", "").split("-")
            start = int(range_match[0]) if range_match[0] else 0
            end = int(range_match[1]) if len(range_match) > 1 and range_match[1] else total_size - 1
            end = min(end, total_size - 1)
            
            chunk_size = end - start + 1
            
            return Response(
                content=video_data[start:end+1],
                status_code=206,
                headers={
                    "Content-Type": "video/mp4",
                    "Content-Range": f"bytes {start}-{end}/{total_size}",
                    "Accept-Ranges": "bytes",
                    "Content-Length": str(chunk_size)
                }
            )
        else:
            return Response(
                content=video_data,
                media_type="video/mp4",
                headers={
                    "Accept-Ranges": "bytes",
                    "Content-Length": str(total_size)
                }
            )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Video error: {str(e)}")
        raise HTTPException(status_code=404, detail="Video not found")
    
    try:
        from bson import ObjectId
        grid_out = await fs.open_download_stream(ObjectId(video_doc["file_id"]))
        
        # Get content type from metadata
        content_type = "video/mp4"
        if grid_out.metadata and "content_type" in grid_out.metadata:
            ct = grid_out.metadata["content_type"]
            # Force mp4 for all videos
            if "video" in ct:
                content_type = "video/mp4"
        
        async def video_stream():
            while True:
                chunk = await grid_out.read(1024 * 1024)
                if not chunk:
                    break
                yield chunk
        
        return StreamingResponse(
            video_stream(), 
            media_type=content_type,
            headers={
                "Accept-Ranges": "bytes",
                "Cache-Control": "no-cache"
            }
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Video streaming error: {str(e)}")

@api_router.get("/videos/feed", response_model=List[Video])
async def get_feed(
    request: Request,
    skip: int = 0,
    limit: int = 20,
    session_token: Optional[str] = Cookie(None)
):
    user = await get_current_user(request, session_token)
    
    videos = await db.videos.find({}, {"_id": 0}).sort("created_at", -1).skip(skip).limit(limit).to_list(limit)
    
    for video in videos:
        like_doc = await db.likes.find_one({"video_id": video["video_id"], "user_id": user.user_id})
        video["is_liked"] = like_doc is not None
    
    return videos

@api_router.get("/videos/for-you", response_model=List[Video])
async def get_for_you_feed(
    request: Request,
    skip: int = 0,
    limit: int = 20,
    session_token: Optional[str] = Cookie(None)
):
    user = await get_current_user(request, session_token)
    
    following_docs = await db.follows.find({"follower_id": user.user_id}, {"_id": 0}).to_list(1000)
    following_ids = [f["following_id"] for f in following_docs]
    
    liked_videos = await db.likes.find({"user_id": user.user_id}, {"_id": 0}).to_list(100)
    liked_video_ids = [l["video_id"] for l in liked_videos]
    
    liked_video_docs = await db.videos.find({"video_id": {"$in": liked_video_ids}}, {"_id": 0}).to_list(100)
    liked_creators = list(set([v["user_id"] for v in liked_video_docs]))
    
    all_videos = await db.videos.find({}, {"_id": 0}).to_list(500)
    
    scored_videos = []
    for video in all_videos:
        score = 0
        
        if video["user_id"] in following_ids:
            score += 3
        
        if video["user_id"] in liked_creators:
            score += 2
        
        engagement = video.get("likes_count", 0) + video.get("comments_count", 0) * 2
        if engagement > 10:
            score += 1
        if engagement > 50:
            score += 1
        if engagement > 100:
            score += 1
        
        score += random.random() * 0.5
        
        scored_videos.append((score, video))
    
    scored_videos.sort(key=lambda x: x[0], reverse=True)
    
    result_videos = [v[1] for v in scored_videos[skip:skip+limit]]
    
    for video in result_videos:
        like_doc = await db.likes.find_one({"video_id": video["video_id"], "user_id": user.user_id})
        video["is_liked"] = like_doc is not None
    
    return result_videos

@api_router.post("/videos/{video_id}/like")
async def like_video(video_id: str, request: Request, session_token: Optional[str] = Cookie(None)):
    user = await get_current_user(request, session_token)
    
    existing = await db.likes.find_one({"video_id": video_id, "user_id": user.user_id})
    if existing:
        return {"message": "Already liked"}
    
    await db.likes.insert_one({
        "like_id": f"like_{uuid.uuid4().hex[:12]}",
        "video_id": video_id,
        "user_id": user.user_id,
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    
    await db.videos.update_one({"video_id": video_id}, {"$inc": {"likes_count": 1}})
    
    video_doc = await db.videos.find_one({"video_id": video_id}, {"_id": 0})
    await db.users.update_one({"user_id": video_doc["user_id"]}, {"$inc": {"total_likes": 1}})
    
    await create_notification(
        video_doc["user_id"],
        user.user_id,
        user.name,
        user.picture,
        "like",
        f"{user.name} liked your video",
        video_id
    )
    
    return {"message": "Liked"}

@api_router.delete("/videos/{video_id}/like")
async def unlike_video(video_id: str, request: Request, session_token: Optional[str] = Cookie(None)):
    user = await get_current_user(request, session_token)
    
    result = await db.likes.delete_one({"video_id": video_id, "user_id": user.user_id})
    if result.deleted_count == 0:
        return {"message": "Not liked"}
    
    await db.videos.update_one({"video_id": video_id}, {"$inc": {"likes_count": -1}})
    
    video_doc = await db.videos.find_one({"video_id": video_id}, {"_id": 0})
    await db.users.update_one({"user_id": video_doc["user_id"]}, {"$inc": {"total_likes": -1}})
    
    return {"message": "Unliked"}

@api_router.get("/videos/{video_id}/comments", response_model=List[Comment])
async def get_comments(video_id: str):
    comments = await db.comments.find({"video_id": video_id}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return comments

@api_router.post("/videos/{video_id}/comments")
async def add_comment(video_id: str, text: str, request: Request, session_token: Optional[str] = Cookie(None)):
    user = await get_current_user(request, session_token)
    
    comment_doc = {
        "comment_id": f"comment_{uuid.uuid4().hex[:12]}",
        "video_id": video_id,
        "user_id": user.user_id,
        "user_name": user.name,
        "user_picture": user.picture,
        "text": text,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.comments.insert_one(comment_doc)
    await db.videos.update_one({"video_id": video_id}, {"$inc": {"comments_count": 1}})
    
    video_doc = await db.videos.find_one({"video_id": video_id}, {"_id": 0})
    await create_notification(
        video_doc["user_id"],
        user.user_id,
        user.name,
        user.picture,
        "comment",
        f"{user.name} commented on your video",
        video_id
    )
    
    return Comment(**comment_doc)

@api_router.post("/videos/{video_id}/share")
async def share_video(video_id: str, request: Request, session_token: Optional[str] = Cookie(None)):
    user = await get_current_user(request, session_token)
    await db.videos.update_one({"video_id": video_id}, {"$inc": {"shares_count": 1}})
    return {"message": "Shared"}

# User endpoints
@api_router.get("/users/{user_id}", response_model=User)
async def get_user(user_id: str):
    user_doc = await db.users.find_one({"user_id": user_id}, {"_id": 0})
    if not user_doc:
        raise HTTPException(status_code=404, detail="User not found")
    return User(**user_doc)

@api_router.put("/users/profile")
async def update_profile(
    request: Request,
    bio: Optional[str] = Form(None),
    name: Optional[str] = Form(None),
    picture: Optional[UploadFile] = File(None),
    session_token: Optional[str] = Cookie(None)
):
    user = await get_current_user(request, session_token)
    
    update_data = {}
    if bio is not None:
        update_data["bio"] = bio
    if name is not None:
        update_data["name"] = name
    
    if picture:
        picture_content = await picture.read()
        picture_id = f"profile_{user.user_id}_{uuid.uuid4().hex[:8]}"
        file_id = await fs.upload_from_stream(
            picture_id,
            io.BytesIO(picture_content),
            metadata={"content_type": picture.content_type}
        )
        picture_url = f"/api/users/profile-picture/{picture_id}"
        update_data["picture"] = picture_url
    
    if update_data:
        await db.users.update_one({"user_id": user.user_id}, {"$set": update_data})
    
    return {"message": "Profile updated", "picture_url": update_data.get("picture")}

@api_router.get("/users/profile-picture/{picture_id}")
async def get_profile_picture(picture_id: str):
    try:
        grid_out = await fs.open_download_stream_by_name(picture_id)
        
        async def picture_stream():
            while True:
                chunk = await grid_out.read(1024 * 1024)
                if not chunk:
                    break
                yield chunk
        
        return StreamingResponse(picture_stream(), media_type="image/jpeg")
    except Exception:
        raise HTTPException(status_code=404, detail="Picture not found")

@api_router.get("/users/{user_id}/videos", response_model=List[Video])
async def get_user_videos(user_id: str, request: Request, session_token: Optional[str] = Cookie(None)):
    user = await get_current_user(request, session_token)
    
    videos = await db.videos.find({"user_id": user_id}, {"_id": 0}).sort("created_at", -1).to_list(100)
    
    for video in videos:
        like_doc = await db.likes.find_one({"video_id": video["video_id"], "user_id": user.user_id})
        video["is_liked"] = like_doc is not None
    
    return videos

@api_router.post("/users/{user_id}/follow")
async def follow_user(user_id: str, request: Request, session_token: Optional[str] = Cookie(None)):
    user = await get_current_user(request, session_token)
    
    if user.user_id == user_id:
        raise HTTPException(status_code=400, detail="Cannot follow yourself")
    
    existing = await db.follows.find_one({"follower_id": user.user_id, "following_id": user_id})
    if existing:
        return {"message": "Already following"}
    
    await db.follows.insert_one({
        "follow_id": f"follow_{uuid.uuid4().hex[:12]}",
        "follower_id": user.user_id,
        "following_id": user_id,
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    
    await db.users.update_one({"user_id": user_id}, {"$inc": {"follower_count": 1}})
    await db.users.update_one({"user_id": user.user_id}, {"$inc": {"following_count": 1}})
    
    await create_notification(
        user_id,
        user.user_id,
        user.name,
        user.picture,
        "follow",
        f"{user.name} started following you",
        None
    )
    
    return {"message": "Followed"}

@api_router.delete("/users/{user_id}/follow")
async def unfollow_user(user_id: str, request: Request, session_token: Optional[str] = Cookie(None)):
    user = await get_current_user(request, session_token)
    
    result = await db.follows.delete_one({"follower_id": user.user_id, "following_id": user_id})
    if result.deleted_count == 0:
        return {"message": "Not following"}
    
    await db.users.update_one({"user_id": user_id}, {"$inc": {"follower_count": -1}})
    await db.users.update_one({"user_id": user.user_id}, {"$inc": {"following_count": -1}})
    
    return {"message": "Unfollowed"}

@api_router.get("/users/{user_id}/is-following")
async def is_following(user_id: str, request: Request, session_token: Optional[str] = Cookie(None)):
    user = await get_current_user(request, session_token)
    existing = await db.follows.find_one({"follower_id": user.user_id, "following_id": user_id})
    return {"is_following": existing is not None}

@api_router.get("/users/{user_id}/followers", response_model=List[User])
async def get_followers(user_id: str):
    follow_docs = await db.follows.find({"following_id": user_id}, {"_id": 0}).to_list(1000)
    follower_ids = [f["follower_id"] for f in follow_docs]
    
    if not follower_ids:
        return []
    
    followers = await db.users.find({"user_id": {"$in": follower_ids}}, {"_id": 0}).to_list(1000)
    return followers

@api_router.get("/users/{user_id}/following", response_model=List[User])
async def get_following(user_id: str):
    follow_docs = await db.follows.find({"follower_id": user_id}, {"_id": 0}).to_list(1000)
    following_ids = [f["following_id"] for f in follow_docs]
    
    if not following_ids:
        return []
    
    following = await db.users.find({"user_id": {"$in": following_ids}}, {"_id": 0}).to_list(1000)
    return following

async def create_notification(user_id: str, from_user_id: str, from_user_name: str, from_user_picture: Optional[str], notif_type: str, message: str, reference_id: Optional[str] = None):
    if user_id == from_user_id:
        return
    
    notification_doc = {
        "notification_id": f"notif_{uuid.uuid4().hex[:12]}",
        "user_id": user_id,
        "from_user_id": from_user_id,
        "from_user_name": from_user_name,
        "from_user_picture": from_user_picture,
        "type": notif_type,
        "message": message,
        "reference_id": reference_id,
        "is_read": False,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.notifications.insert_one(notification_doc)

@api_router.get("/notifications", response_model=List[Notification])
async def get_notifications(request: Request, skip: int = 0, limit: int = 50, session_token: Optional[str] = Cookie(None)):
    user = await get_current_user(request, session_token)
    notifications = await db.notifications.find({"user_id": user.user_id}, {"_id": 0}).sort("created_at", -1).skip(skip).limit(limit).to_list(limit)
    return notifications

@api_router.get("/notifications/unread-count")
async def get_unread_count(request: Request, session_token: Optional[str] = Cookie(None)):
    user = await get_current_user(request, session_token)
    count = await db.notifications.count_documents({"user_id": user.user_id, "is_read": False})
    return {"count": count}

@api_router.post("/notifications/{notification_id}/read")
async def mark_notification_read(notification_id: str, request: Request, session_token: Optional[str] = Cookie(None)):
    user = await get_current_user(request, session_token)
    await db.notifications.update_one(
        {"notification_id": notification_id, "user_id": user.user_id},
        {"$set": {"is_read": True}}
    )
    return {"message": "Marked as read"}

@api_router.post("/notifications/mark-all-read")
async def mark_all_read(request: Request, session_token: Optional[str] = Cookie(None)):
    user = await get_current_user(request, session_token)
    await db.notifications.update_many(
        {"user_id": user.user_id, "is_read": False},
        {"$set": {"is_read": True}}
    )
    return {"message": "All marked as read"}

# Live streaming endpoints
@api_router.post("/live/start")
async def start_live(title: str, request: Request, session_token: Optional[str] = Cookie(None)):
    user = await get_current_user(request, session_token)
    
    existing = await db.live_streams.find_one({"user_id": user.user_id, "is_live": True})
    if existing:
        return {"stream_id": existing["stream_id"]}
    
    stream_id = f"stream_{uuid.uuid4().hex[:12]}"
    stream_doc = {
        "stream_id": stream_id,
        "user_id": user.user_id,
        "user_name": user.name,
        "user_picture": user.picture,
        "title": title,
        "is_live": True,
        "viewer_count": 0,
        "started_at": datetime.now(timezone.utc).isoformat()
    }
    await db.live_streams.insert_one(stream_doc)
    
    return {"stream_id": stream_id}

@api_router.post("/live/{stream_id}/end")
async def end_live(stream_id: str, request: Request, session_token: Optional[str] = Cookie(None)):
    user = await get_current_user(request, session_token)
    
    stream_doc = await db.live_streams.find_one({"stream_id": stream_id}, {"_id": 0})
    if not stream_doc or stream_doc["user_id"] != user.user_id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    await db.live_streams.update_one({"stream_id": stream_id}, {"$set": {"is_live": False}})
    
    return {"message": "Stream ended"}

@api_router.get("/live/active", response_model=List[LiveStream])
async def get_active_streams():
    streams = await db.live_streams.find({"is_live": True}, {"_id": 0}).sort("started_at", -1).to_list(50)
    return streams

@api_router.get("/live/{stream_id}", response_model=LiveStream)
async def get_stream(stream_id: str):
    stream_doc = await db.live_streams.find_one({"stream_id": stream_id}, {"_id": 0})
    if not stream_doc:
        raise HTTPException(status_code=404, detail="Stream not found")
    return LiveStream(**stream_doc)

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

socket_app = socketio.ASGIApp(sio, app)

@sio.event
async def connect(sid, environ):
    print(f"Client connected: {sid}")

@sio.event
async def disconnect(sid):
    print(f"Client disconnected: {sid}")

@sio.event
async def join_stream(sid, data):
    stream_id = data.get('stream_id')
    await sio.enter_room(sid, stream_id)
    await db.live_streams.update_one({"stream_id": stream_id}, {"$inc": {"viewer_count": 1}})
    await sio.emit('viewer_joined', {'stream_id': stream_id}, room=stream_id)

@sio.event
async def leave_stream(sid, data):
    stream_id = data.get('stream_id')
    await sio.leave_room(sid, stream_id)
    await db.live_streams.update_one({"stream_id": stream_id}, {"$inc": {"viewer_count": -1}})

@sio.event
async def webrtc_offer(sid, data):
    stream_id = data.get('stream_id')
    await sio.emit('webrtc_offer', {'offer': data.get('offer'), 'sender': sid}, room=stream_id, skip_sid=sid)

@sio.event
async def webrtc_answer(sid, data):
    target = data.get('target')
    await sio.emit('webrtc_answer', {'answer': data.get('answer'), 'sender': sid}, to=target)

@sio.event
async def webrtc_ice_candidate(sid, data):
    stream_id = data.get('stream_id')
    target = data.get('target')
    if target:
        await sio.emit('webrtc_ice_candidate', {'candidate': data.get('candidate'), 'sender': sid}, to=target)
    else:
        await sio.emit('webrtc_ice_candidate', {'candidate': data.get('candidate'), 'sender': sid}, room=stream_id, skip_sid=sid)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()