import { useState, useEffect } from 'react';
import { Header } from '@/components/layout/Header';
import { useAuth } from '@/contexts/AuthContext';
import { addressService } from '@/services/addressService';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { User, MapPin, Plus, Pencil, Trash2, Check } from 'lucide-react';
import { toast } from 'sonner';

const Profile = () => {
  const { user, updateProfile } = useAuth();
const [addresses, setAddresses] = useState<any[]>([]);
const [isEditing, setIsEditing] = useState(false);
const [showAddAddress, setShowAddAddress] = useState(false);
const [newAddress, setNewAddress] = useState({ label: '', addressText: '' });

const [profile, setProfile] = useState({
  name: user?.name || '',
});

useEffect(() => {
  if (!user) return;

  const loadAddresses = async () => {
    try {
      const data = await addressService.listByUser(user.id);
      setAddresses(data);
    } catch {
      toast.error('Failed to load addresses');
    }
  };

  loadAddresses();
}, [user]);

  const handleSaveProfile = async () => {
  const result = await updateProfile({ name: profile.name });
  if (!result.success) {
    toast.error(result.error || 'Failed to update profile');
    return;
  }

  toast.success('Profile updated successfully');
  setIsEditing(false);
};

  const handleAddAddress = async () => {
  if (!newAddress.label || !newAddress.addressText) {
    toast.error('Please fill all address fields');
    return;
  }

  try {
    await addressService.create({
      userId: user!.id,
      label: newAddress.label,
      addressText: newAddress.addressText,
      isDefault: addresses.length === 0,
    });

    const updated = await addressService.listByUser(user!.id);
    setAddresses(updated);

    setNewAddress({ label: '', addressText: '' });
    setShowAddAddress(false);
    toast.success('Address added successfully');
  } catch {
    toast.error('Failed to add address');
  }
};

  const handleDeleteAddress = async (id: string) => {
  try {
    await addressService.delete(id);
    setAddresses(addresses.filter(a => a.id !== id));
    toast.success('Address deleted');
  } catch {
    toast.error('Failed to delete address');
  }
};

  const handleSetDefault = async (id: string) => {
  try {
    await addressService.setDefault(id, user!.id);
    const updated = await addressService.listByUser(user!.id);
    setAddresses(updated);
    toast.success('Default address updated');
  } catch {
    toast.error('Failed to update default address');
  }
};

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="container py-8 max-w-3xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">Profile</h1>
          <p className="text-muted-foreground">Manage your account and addresses</p>
        </div>

        <div className="space-y-6">
          {/* Personal Information */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-primary flex items-center justify-center">
                  <User className="h-5 w-5 text-primary-foreground" />
                </div>
                <CardTitle>Personal Information</CardTitle>
              </div>
              {!isEditing && (
                <Button variant="outline" size="sm" onClick={() => setIsEditing(true)}>
                  <Pencil className="h-4 w-4" />
                  Edit
                </Button>
              )}
            </CardHeader>
            <CardContent className="space-y-4">
              {isEditing ? (
                <>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="name">Full Name</Label>
                      <Input
                        id="name"
                        value={profile.name}
                        onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Phone Number</Label>
                    <Input value={user?.phone} disabled />
                    <p className="text-xs text-muted-foreground">Phone number cannot be changed</p>
                  </div>
                  <div className="flex gap-2">
                    <Button onClick={handleSaveProfile}>Save Changes</Button>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setProfile({ name: user?.name || '' });
                        setIsEditing(false);
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                </>
              ) : (
                <div className="space-y-3">
                  <div className="flex justify-between py-2">
                    <span className="text-muted-foreground">Name</span>
                    <span className="font-medium">{profile.name}</span>
                  </div>
                  <Separator />
                  <Separator />
                  <div className="flex justify-between py-2">
                    <span className="text-muted-foreground">Phone</span>
                    <span className="font-medium">{user?.phone}</span>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Addresses */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-accent/10 flex items-center justify-center">
                  <MapPin className="h-5 w-5 text-accent" />
                </div>
                <CardTitle>Delivery Addresses</CardTitle>
              </div>
              {!showAddAddress && (
                <Button variant="outline" size="sm" onClick={() => setShowAddAddress(true)}>
                  <Plus className="h-4 w-4" />
                  Add Address
                </Button>
              )}
            </CardHeader>
            <CardContent className="space-y-4">
              {showAddAddress && (
                <div className="p-4 rounded-lg border border-dashed border-border space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="addressLabel">Label</Label>
                    <Input
                      id="addressLabel"
                      placeholder="e.g., Home, Office"
                      value={newAddress.label}
                      onChange={(e) => setNewAddress({ ...newAddress, label: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="addressText">Address</Label>
                    <Textarea
                      id="addressText"
                      placeholder="Enter full address"
                      value={newAddress.addressText}
                      onChange={(e) => setNewAddress({ ...newAddress, addressText: e.target.value })}
                      rows={2}
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button onClick={handleAddAddress} size="sm">Add Address</Button>
                    <Button variant="outline" size="sm" onClick={() => setShowAddAddress(false)}>Cancel</Button>
                  </div>
                </div>
              )}

              {addresses.length === 0 && !showAddAddress ? (
                <p className="text-center text-muted-foreground py-4">
                  No addresses saved yet
                </p>
              ) : (
                <div className="space-y-3">
                  {addresses.map((address) => (
                    <div
                      key={address.id}
                      className="p-4 rounded-lg border border-border hover:border-accent/50 transition-colors"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-medium">{address.label}</span>
                            {address.isDefault && (
                              <Badge variant="secondary" className="text-xs">Default</Badge>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground mt-1">
                            {address.addressText}
                          </p>
                        </div>
                        <div className="flex gap-1">
                          {!address.isDefault && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => handleSetDefault(address.id)}
                            >
                              <Check className="h-4 w-4" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-destructive hover:text-destructive"
                            onClick={() => handleDeleteAddress(address.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default Profile;
