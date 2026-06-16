import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { supabase } from '../../supabase';
import { useAuth } from '../../context/AuthContext';
import { UploadCloud, X } from 'lucide-react';

const NewAd = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  
  const [formData, setFormData] = useState({
    title: '',
    designation: '',
    spaceType: 'BedSpace',
    currency: '$',
    price: '',
    availableFrom: ''
  });
  
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [originalImage, setOriginalImage] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  
  const { id } = useParams();
  
  useEffect(() => {
    if (id) {
      fetchAd();
    }
  }, [id]);

  const fetchAd = async () => {
    try {
      const { data, error } = await supabase.from('listings').select('*').eq('id', id).single();
      if (error) throw error;
      if (data) {
        setFormData({
          title: data.title || '',
          designation: data.designation || '',
          spaceType: data.type || 'BedSpace',
          currency: data.currency || '$',
          price: data.price || '',
          availableFrom: data.availableFrom || ''
        });
        if (data.image) {
          setPreview(data.image);
          setOriginalImage(data.image);
        }
      }
    } catch (err) {
      setError("Failed to load ad: " + err.message);
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleFileDrop = (e) => {
    e.preventDefault();
    const droppedFile = e.dataTransfer ? e.dataTransfer.files[0] : e.target.files[0];
    if (droppedFile) {
      setFile(droppedFile);
      setPreview(URL.createObjectURL(droppedFile));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    if (!formData.title || !formData.designation || !formData.price || !formData.availableFrom || !formData.spaceType || !formData.currency) {
      setError('Please fill in all required fields.');
      return;
    }

    setUploading(true);

    try {
      let imageUrl = null;
      
      // Upload image to BedSpace bucket if provided
      if (file) {
        const fileExt = file.name.split('.').pop();
        const fileName = `listings/${user.id}-${Math.random()}.${fileExt}`;
        
        const { error: uploadError } = await supabase.storage
          .from('BedSpace')
          .upload(fileName, file);

        if (uploadError) throw uploadError;

        const { data: publicUrlData } = supabase.storage
          .from('BedSpace')
          .getPublicUrl(fileName);
          
        imageUrl = publicUrlData.publicUrl;
      } else if (!preview) {
        imageUrl = null;
      } else {
        imageUrl = originalImage;
      }

      if (id) {
        // Update existing ad
        const { error: updateError } = await supabase.from('listings').update({
          title: formData.title,
          type: formData.designation,
          spaceType: formData.spaceType,
          currency: formData.currency,
          price: parseFloat(formData.price),
          availableFrom: formData.availableFrom,
          image: imageUrl
        }).eq('id', id);

        if (updateError) throw updateError;
      } else {
        // Insert into listings table
        const { error: insertError } = await supabase.from('listings').insert([{
          ownerId: user.id,
          title: formData.title,
          type: formData.designation,
          spaceType: formData.spaceType,
          currency: formData.currency,
          price: parseFloat(formData.price),
          availableFrom: formData.availableFrom,
          image: imageUrl || 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&q=80&w=300',
          isPublished: true // Publish immediately by default
        }]);

        if (insertError) throw insertError;
      }
      
      navigate('/owner/ads');
    } catch (err) {
      setError(err.message);
      setUploading(false);
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: '24px' }}>
        <button onClick={() => navigate('/owner/ads')} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '14px', color: 'var(--text-secondary)' }}>
          &lt; Back to Ads
        </button>
      </div>

      <h2 style={{ fontSize: '24px', marginBottom: '24px' }}>{id ? 'Edit Advertisement' : 'Create New Advertisement'}</h2>

      {error && <div style={{ background: 'var(--danger-bg)', color: 'var(--danger)', padding: '12px', borderRadius: '8px', marginBottom: '16px' }}>{error}</div>}

      <form onSubmit={handleSubmit} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        
        {/* Media Upload Zone */}
        <div>
          <label style={{ fontSize: '14px', fontWeight: '600', marginBottom: '8px', display: 'block' }}>Media Upload Zone</label>
          <div 
            onDragOver={(e) => e.preventDefault()} 
            onDrop={handleFileDrop}
            style={{ 
              border: '2px dashed var(--border-color)', 
              borderRadius: '12px', 
              padding: '40px 20px', 
              textAlign: 'center',
              background: 'var(--bg-main)',
              position: 'relative',
              cursor: 'pointer'
            }}
            onClick={() => document.getElementById('ad-image-upload').click()}
          >
            {preview ? (
              <div style={{ position: 'relative', display: 'inline-block' }}>
                <img src={preview} alt="Preview" style={{ maxHeight: '150px', borderRadius: '8px' }} />
                <button type="button" onClick={(e) => { e.stopPropagation(); setFile(null); setPreview(null); }} style={{ position: 'absolute', top: '-10px', right: '-10px', background: 'var(--danger)', color: 'white', border: 'none', borderRadius: '50%', width: '24px', height: '24px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><X size={14}/></button>
              </div>
            ) : (
              <div style={{ color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                <UploadCloud size={32} color="var(--primary-color)" />
                <span>Drag and drop an image here, or click to browse</span>
              </div>
            )}
            <input id="ad-image-upload" type="file" accept="image/*" onChange={handleFileDrop} style={{ display: 'none' }} />
          </div>
        </div>

        <div>
          <label style={{ fontSize: '14px', fontWeight: '600', marginBottom: '8px', display: 'block' }}>Space Type</label>
          <select 
            name="spaceType" 
            value={formData.spaceType} 
            onChange={handleChange} 
            required
            style={{ margin: 0, width: '100%' }}
          >
            <option value="BedSpace">BedSpace</option>
            <option value="Single Bedroom">Single Bedroom</option>
            <option value="Single Bedroom SC">Single Bedroom SC</option>
            <option value="Chamber & Hall">Chamber & Hall</option>
            <option value="Flat">Flat</option>
          </select>
        </div>

        <div>
          <label style={{ fontSize: '14px', fontWeight: '600', marginBottom: '8px', display: 'block' }}>Listing Title</label>
          <input 
            type="text" 
            name="title" 
            value={formData.title} 
            onChange={handleChange} 
            placeholder='e.g., "Single Bunk - Room 4"' 
            required
            style={{ margin: 0 }}
          />
        </div>

        <div>
          <label style={{ fontSize: '14px', fontWeight: '600', marginBottom: '8px', display: 'block' }}>Inventory Designation</label>
          {/* Blueprint says pulling from spaces table. Since we don't have a spaces table, we will use an input or hardcoded dropdown. We'll use input that suggests format */}
          <input 
            type="text" 
            name="designation" 
            value={formData.designation} 
            onChange={handleChange} 
            placeholder='e.g., "Room 4 - Bed D (Bunk Lower)"' 
            required
            style={{ margin: 0 }}
          />
        </div>

        <div>
          <label style={{ fontSize: '14px', fontWeight: '600', marginBottom: '8px', display: 'block' }}>Currency</label>
          <select 
            name="currency" 
            value={formData.currency} 
            onChange={handleChange} 
            required
            style={{ margin: 0, width: '100%' }}
          >
            <option value="$">USD ($)</option>
            <option value="€">EUR (€)</option>
            <option value="£">GBP (£)</option>
            <option value="₵">GHS (₵)</option>
            <option value="₦">NGN (₦)</option>
            <option value="د.إ">AED (د.إ)</option>
          </select>
        </div>

        <div>
          <label style={{ fontSize: '14px', fontWeight: '600', marginBottom: '8px', display: 'block' }}>Pricing</label>
          <div style={{ position: 'relative' }}>
            <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)', fontWeight: 'bold' }}>{formData.currency}</span>
            <input 
              type="number" 
              name="price" 
              value={formData.price} 
              onChange={handleChange} 
              placeholder='128.00' 
              min="0"
              step="0.01"
              required
              style={{ margin: 0, paddingLeft: '28px' }}
            />
          </div>
        </div>

        <div>
          <label style={{ fontSize: '14px', fontWeight: '600', marginBottom: '8px', display: 'block' }}>Availability Date</label>
          <input 
            type="date" 
            name="availableFrom" 
            value={formData.availableFrom} 
            onChange={handleChange} 
            required
            style={{ margin: 0 }}
          />
        </div>

        <div style={{ display: 'flex', gap: '16px', marginTop: '16px' }}>
          <button type="button" className="btn" onClick={() => navigate('/owner/ads')} style={{ flex: 1, background: 'transparent', border: '1px solid var(--border-color)', color: 'var(--text-main)' }}>
            Cancel
          </button>
          <button type="submit" className="btn" disabled={uploading} style={{ flex: 2, display: 'flex', justifyContent: 'center' }}>
            {uploading ? <div className="spin" style={{ width: '20px', height: '20px', border: '2px solid white', borderTopColor: 'transparent', borderRadius: '50%' }}></div> : (id ? 'Update Advertisement' : 'Publish Advertisement')}
          </button>
        </div>
      </form>
    </div>
  );
};

export default NewAd;
