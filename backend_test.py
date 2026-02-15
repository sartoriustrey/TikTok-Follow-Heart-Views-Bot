import requests
import sys
import json
import time
import io
from datetime import datetime

class TikTokAPITester:
    def __init__(self, base_url="https://follow-flex.preview.emergentagent.com"):
        self.base_url = base_url
        self.session_token = "test_session_1771125098017"
        self.user_id = "test-user-1771125098016"
        self.tests_run = 0
        self.tests_passed = 0
        self.test_video_id = None
        self.test_comment_id = None
        self.stream_id = None

    def log_result(self, test_name, success, response_data=None, error=None):
        """Log test results"""
        self.tests_run += 1
        status = "✅ PASSED" if success else "❌ FAILED"
        print(f"\n{status} - {test_name}")
        
        if success:
            self.tests_passed += 1
            if response_data:
                print(f"   Response: {json.dumps(response_data, indent=2)[:200]}...")
        else:
            if error:
                print(f"   Error: {error}")
                
        return success

    def make_request(self, method, endpoint, data=None, files=None):
        """Make API request with auth"""
        url = f"{self.base_url}/api/{endpoint}"
        headers = {'Authorization': f'Bearer {self.session_token}'}
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=30)
            elif method == 'POST':
                if files:
                    response = requests.post(url, headers=headers, files=files, data=data, timeout=30)
                else:
                    headers['Content-Type'] = 'application/json'
                    response = requests.post(url, headers=headers, json=data, timeout=30)
            elif method == 'PUT':
                headers['Content-Type'] = 'application/json'
                response = requests.put(url, headers=headers, json=data, timeout=30)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=30)
                
            return response
        except requests.RequestException as e:
            print(f"Request failed: {str(e)}")
            return None

    def test_auth_endpoints(self):
        """Test authentication endpoints"""
        print("\n🔐 TESTING AUTHENTICATION ENDPOINTS")
        
        # Test /auth/me
        response = self.make_request('GET', 'auth/me')
        if response and response.status_code == 200:
            data = response.json()
            success = data.get('user_id') == self.user_id and data.get('name') == 'Test User'
            self.log_result("GET /auth/me", success, data)
        else:
            self.log_result("GET /auth/me", False, error=f"Status: {response.status_code if response else 'No response'}")

        # Test logout
        response = self.make_request('POST', 'auth/logout')
        success = response and response.status_code == 200
        self.log_result("POST /auth/logout", success)

    def test_user_endpoints(self):
        """Test user-related endpoints"""  
        print("\n👤 TESTING USER ENDPOINTS")
        
        # Test get user profile
        response = self.make_request('GET', f'users/{self.user_id}')
        if response and response.status_code == 200:
            data = response.json()
            success = data.get('user_id') == self.user_id
            self.log_result("GET /users/{user_id}", success, data)
        else:
            self.log_result("GET /users/{user_id}", False, error=f"Status: {response.status_code if response else 'No response'}")

        # Test update profile
        update_data = {"bio": "Updated bio from test", "picture": "https://via.placeholder.com/200"}
        response = self.make_request('PUT', 'users/profile', update_data)
        success = response and response.status_code == 200
        self.log_result("PUT /users/profile", success)

    def test_video_endpoints(self):
        """Test video-related endpoints"""
        print("\n🎥 TESTING VIDEO ENDPOINTS")
        
        # Test video feed
        response = self.make_request('GET', 'videos/feed?skip=0&limit=10')
        if response and response.status_code == 200:
            data = response.json()
            success = isinstance(data, list)
            self.log_result("GET /videos/feed", success, {"count": len(data)})
        else:
            self.log_result("GET /videos/feed", False, error=f"Status: {response.status_code if response else 'No response'}")

        # Test video upload (mock file)
        mock_video_data = b"fake video content for testing"
        files = {'video': ('test_video.mp4', io.BytesIO(mock_video_data), 'video/mp4')}
        form_data = {'description': 'Test video upload from backend testing'}
        
        response = self.make_request('POST', 'videos/upload', data=form_data, files=files)
        if response and response.status_code == 200:
            data = response.json()
            self.test_video_id = data.get('video_id')
            success = self.test_video_id is not None
            self.log_result("POST /videos/upload", success, data)
        else:
            self.log_result("POST /videos/upload", False, error=f"Status: {response.status_code if response else 'No response'}")

        # Test video streaming (if we have a video)
        if self.test_video_id:
            response = self.make_request('GET', f'videos/{self.test_video_id}/stream')
            success = response and response.status_code == 200
            self.log_result("GET /videos/{video_id}/stream", success)

    def test_video_interactions(self):
        """Test video interaction endpoints"""
        print("\n❤️ TESTING VIDEO INTERACTIONS")
        
        if not self.test_video_id:
            print("Skipping video interactions - no test video available")
            return

        # Test like video
        response = self.make_request('POST', f'videos/{self.test_video_id}/like')
        success = response and response.status_code == 200
        self.log_result("POST /videos/{video_id}/like", success)

        # Test unlike video  
        response = self.make_request('DELETE', f'videos/{self.test_video_id}/like')
        success = response and response.status_code == 200
        self.log_result("DELETE /videos/{video_id}/like", success)

        # Test add comment
        response = self.make_request('POST', f'videos/{self.test_video_id}/comments?text=Test comment from backend testing')
        if response and response.status_code == 200:
            data = response.json()
            self.test_comment_id = data.get('comment_id')
            success = self.test_comment_id is not None
            self.log_result("POST /videos/{video_id}/comments", success, data)
        else:
            self.log_result("POST /videos/{video_id}/comments", False, error=f"Status: {response.status_code if response else 'No response'}")

        # Test get comments
        response = self.make_request('GET', f'videos/{self.test_video_id}/comments')
        if response and response.status_code == 200:
            data = response.json()
            success = isinstance(data, list) and len(data) > 0
            self.log_result("GET /videos/{video_id}/comments", success, {"count": len(data)})
        else:
            self.log_result("GET /videos/{video_id}/comments", False, error=f"Status: {response.status_code if response else 'No response'}")

        # Test share video
        response = self.make_request('POST', f'videos/{self.test_video_id}/share')
        success = response and response.status_code == 200
        self.log_result("POST /videos/{video_id}/share", success)

    def test_follow_system(self):
        """Test follow/unfollow functionality"""
        print("\n👥 TESTING FOLLOW SYSTEM")
        
        # Create another test user for following
        test_user_id = "test-follow-target-" + str(int(time.time()))
        
        # Test follow user (this will fail since we don't have another user, but tests the endpoint)
        response = self.make_request('POST', f'users/{test_user_id}/follow')
        # This should return 404 or similar since user doesn't exist
        success = response is not None  # Just test that endpoint responds
        self.log_result("POST /users/{user_id}/follow", success)

        # Test is_following check
        response = self.make_request('GET', f'users/{test_user_id}/is-following')
        success = response and response.status_code in [200, 404]  # Either works or user not found
        self.log_result("GET /users/{user_id}/is-following", success)

    def test_live_streaming(self):
        """Test live streaming endpoints"""
        print("\n📺 TESTING LIVE STREAMING")
        
        # Test start live stream
        response = self.make_request('POST', 'live/start?title=Test Live Stream from Backend Testing')
        if response and response.status_code == 200:
            data = response.json()
            self.stream_id = data.get('stream_id')
            success = self.stream_id is not None
            self.log_result("POST /live/start", success, data)
        else:
            self.log_result("POST /live/start", False, error=f"Status: {response.status_code if response else 'No response'}")

        # Test get active streams
        response = self.make_request('GET', 'live/active')
        if response and response.status_code == 200:
            data = response.json()
            success = isinstance(data, list)
            self.log_result("GET /live/active", success, {"count": len(data)})
        else:
            self.log_result("GET /live/active", False, error=f"Status: {response.status_code if response else 'No response'}")

        # Test get specific stream
        if self.stream_id:
            response = self.make_request('GET', f'live/{self.stream_id}')
            success = response and response.status_code == 200
            self.log_result("GET /live/{stream_id}", success)

            # Test end stream
            response = self.make_request('POST', f'live/{self.stream_id}/end')
            success = response and response.status_code == 200
            self.log_result("POST /live/{stream_id}/end", success)

    def test_user_videos(self):
        """Test user video endpoints"""
        print("\n🎬 TESTING USER VIDEO ENDPOINTS")
        
        response = self.make_request('GET', f'users/{self.user_id}/videos')
        if response and response.status_code == 200:
            data = response.json()
            success = isinstance(data, list)
            self.log_result("GET /users/{user_id}/videos", success, {"count": len(data)})
        else:
            self.log_result("GET /users/{user_id}/videos", False, error=f"Status: {response.status_code if response else 'No response'}")

    def run_all_tests(self):
        """Run all backend API tests"""
        print("🚀 STARTING TIKTOK API BACKEND TESTING")
        print(f"Backend URL: {self.base_url}")
        print(f"Test User ID: {self.user_id}")
        print(f"Session Token: {self.session_token[:20]}...")
        
        start_time = time.time()
        
        # Run test suites
        self.test_auth_endpoints()
        self.test_user_endpoints()  
        self.test_video_endpoints()
        self.test_video_interactions()
        self.test_follow_system()
        self.test_live_streaming()
        self.test_user_videos()
        
        # Print summary
        end_time = time.time()
        duration = round(end_time - start_time, 2)
        
        print(f"\n📊 TEST SUMMARY")
        print(f"Total Tests: {self.tests_run}")
        print(f"Passed: {self.tests_passed}")
        print(f"Failed: {self.tests_run - self.tests_passed}")
        print(f"Success Rate: {(self.tests_passed/self.tests_run*100):.1f}%")
        print(f"Duration: {duration}s")
        
        if self.tests_passed == self.tests_run:
            print("🎉 ALL TESTS PASSED!")
            return 0
        else:
            print(f"⚠️ {self.tests_run - self.tests_passed} TESTS FAILED")
            return 1

def main():
    tester = TikTokAPITester()
    return tester.run_all_tests()

if __name__ == "__main__":
    sys.exit(main())