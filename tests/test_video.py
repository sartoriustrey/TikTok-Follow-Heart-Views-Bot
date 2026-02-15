import requests
import sys

# Create a small test video
with open('/tmp/test.mp4', 'wb') as f:
    # Write minimal MP4 header
    f.write(b'\x00\x00\x00\x20\x66\x74\x79\x70\x69\x73\x6f\x6d')
    f.write(b'\x00' * 1000000)  # 1MB of data

# Upload as Trey
api_url = sys.argv[1]
with open('/tmp/test.mp4', 'rb') as f:
    # Login first
    login_resp = requests.post(f"{api_url}/api/auth/login", 
        json={"email": "trey@socialapp.com", "password": "TreySocial2026!"})
    
    cookies = login_resp.cookies
    
    # Upload video
    files = {'video': ('test.mp4', f, 'video/mp4')}
    data = {'description': 'Test video from Trey! 🔥'}
    
    upload_resp = requests.post(f"{api_url}/api/videos/upload", 
        files=files, data=data, cookies=cookies)
    
    if upload_resp.ok:
        result = upload_resp.json()
        print(f"✅ Video uploaded: {result['video_id']}")
        
        # Check engagement
        import time
        time.sleep(2)
        
        feed_resp = requests.get(f"{api_url}/api/videos/feed", cookies=cookies)
        if feed_resp.ok:
            videos = feed_resp.json()
            if videos:
                v = videos[0]
                print(f"✅ Video in feed!")
                print(f"   Likes: {v['likes_count']}")
                print(f"   Comments: {v['comments_count']}")
    else:
        print(f"❌ Upload failed: {upload_resp.text}")
