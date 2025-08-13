"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { LogIn, LogOut } from "lucide-react"

// Extend Window interface for Google APIs
declare global {
  interface Window {
    google?: {
      accounts: {
        oauth2: {
          initTokenClient: (config: {
            client_id: string
            scope: string
            callback: (response: { access_token?: string; error?: string }) => void
          }) => {
            requestAccessToken: () => void
          }
        }
      }
    }
  }
}

interface GoogleUser {
  id: string
  name: string
  email: string
  picture: string
}

export function GoogleAuthButton() {
  const [user, setUser] = useState<GoogleUser | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    // Check if user is already signed in
    const savedUser = localStorage.getItem("google_user")
    if (savedUser) {
      setUser(JSON.parse(savedUser))
    }
  }, [])

  const handleSignIn = async () => {
    setIsLoading(true)
    try {
      // Initialize Google Sign-In
      if (typeof window !== "undefined" && window.google) {
        window.google.accounts.oauth2
          .initTokenClient({
            client_id: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID!,
            scope: "https://www.googleapis.com/auth/documents",
            callback: (response: { access_token?: string; error?: string }) => {
              if (response.access_token) {
                localStorage.setItem("google_access_token", response.access_token)
                // Get user info
                fetchUserInfo(response.access_token)
              }
            },
          })
          .requestAccessToken()
      }
    } catch (error) {
      console.error("Sign in failed:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const fetchUserInfo = async (accessToken: string) => {
    try {
      const response = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      })
      const userInfo = await response.json()
      const googleUser: GoogleUser = {
        id: userInfo.id,
        name: userInfo.name,
        email: userInfo.email,
        picture: userInfo.picture,
      }
      setUser(googleUser)
      localStorage.setItem("google_user", JSON.stringify(googleUser))
    } catch (error) {
      console.error("Failed to fetch user info:", error)
    }
  }

  const handleSignOut = () => {
    setUser(null)
    localStorage.removeItem("google_user")
    localStorage.removeItem("google_access_token")
  }

  if (user) {
    return (
      <div className="flex items-center space-x-2">
        <Avatar className="w-8 h-8">
          <AvatarImage src={user.picture || "/placeholder.svg"} alt={user.name} />
          <AvatarFallback>{user.name.charAt(0)}</AvatarFallback>
        </Avatar>
        <Button variant="outline" size="sm" onClick={handleSignOut} className="text-xs bg-transparent">
          <LogOut className="w-3 h-3 mr-1" />
          Sign Out
        </Button>
      </div>
    )
  }

  return (
    <Button variant="outline" size="sm" onClick={handleSignIn} disabled={isLoading} className="text-xs bg-transparent">
      <LogIn className="w-3 h-3 mr-1" />
      {isLoading ? "Signing in..." : "Sign in with Google"}
    </Button>
  )
}
