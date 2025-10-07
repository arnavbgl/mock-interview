import React from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'

export const Profile: React.FC = () => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Profile</h1>
        <p className="text-gray-600 mt-1">Manage your profile and interview preferences</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Profile Management</CardTitle>
          <CardDescription>Update your personal information and interview settings</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-gray-600">Profile page coming soon...</p>
        </CardContent>
      </Card>
    </div>
  )
}
