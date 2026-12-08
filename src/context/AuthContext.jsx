import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

const KISAN_DEMO = {
  id: 'user-basic-101', role: 'kisan', roles: ['kisan'], name: 'Ramesh Kumar', emailOrPhone: '9876501234', password: 'password123',
  location: 'Samrala, Ludhiana, Punjab', state: 'Punjab', district: 'Ludhiana', tehsil: 'Samrala Block',
  block: 'Samrala Block', districtBlock: 'Ludhiana / Samrala Block', pinCode: '141114',
  landSize: '4.5', landArea: '4.5', soilType: 'Alluvial Sandy Loam (pH 7.4)',
  irrigationSource: 'Solar Tubewell & Minor Canal Distributary', soilHealthCardNo: 'SHC-PB-LDH-2025-8812',
  primaryCrops: 'Wheat (PBW-826) & Mustard (Giriraj)', avatarInitials: 'RK'
};

const SELLER_DEMO = {
  id: 'seller-gurpreet-201', role: 'seller', roles: ['kisan', 'seller'], name: 'Sardar Gurpreet Singh', emailOrPhone: '9876543210', password: 'password123',
  businessName: 'GreenFields Organic Farm & Agro Supplies', farmName: 'GreenFields Organic Farm & Agro Supplies',
  category: 'Seeds, Fertilizers, Equipment', pickupAddress: 'GT Road Mandi Complex, Samrala Chowk, Ludhiana - 141114',
  licenseGstId: 'PB-AGRI-GST-03AABCG1234F1Z5', location: 'Ludhiana, Punjab', state: 'Punjab', district: 'Ludhiana',
  landArea: '25 Acres', certification: 'APEDA Certified Organic (Reg: NPOP/IN/2024/098)',
  farmBio: 'Specializing in chemical-free Sharbati wheat, basmati paddy, and certified organic seed varieties.', avatarInitials: 'GS'
};

const CONSULTANT_DEMO = {
  id: 'consultant-ramesh-302', role: 'consultant', roles: ['kisan', 'consultant'], name: 'Dr. Ramesh Verma', emailOrPhone: 'r.verma@pau.edu', password: 'password123',
  designation: 'Principal Soil Scientist & Micronutrient Extension Head', title: 'Principal Soil Scientist & Micronutrient Extension Head',
  institution: 'Punjab Agricultural University (PAU), Ludhiana', affiliatedUniversity: 'Punjab Agricultural University (PAU), Ludhiana',
  icarExtensionId: 'ICAR-PAU-PB-2008-4109', registrationNumber: 'ICAR-PAU-PB-2008-4109',
  agronomicSpecialties: 'Soil Health & Split Nitrogen Dosage, Precision Irrigation, Organic Bio-Pesticides, Yellow Rust Control',
  location: 'PAU Campus, Ferozepur Road, Ludhiana', state: 'Punjab', district: 'Ludhiana',
  qualifications: 'Ph.D. Soil Science & Agricultural Chemistry (IARI New Delhi)', experience: '18+ Years Field Extension',
  specializations: ['Soil Health & Split Nitrogen Dosage', 'Precision Irrigation & Water Management', 'Organic Bio-Pesticides & Neemastra', 'Fungal Disease Control (Yellow Rust)'],
  avatarInitials: 'RV'
};

const SERVICE_PROVIDER_DEMO = {
  id: 'provider-satnam-401',
  role: 'service_provider',
  roles: ['kisan', 'service_provider'],
  name: 'Satnam Singh CHC',
  emailOrPhone: '9876540000',
  password: 'password123',
  hubName: 'Satnam Singh CHC — 55 HP Tractor & Happy Seeder',
  fleetCategory: 'Land Prep & Ploughing',
  chcLicenseId: 'PB-CHC-LDH-2026-401',
  location: 'Samrala Road, Ludhiana, Punjab',
  state: 'Punjab',
  district: 'Ludhiana',
  avatarInitials: 'SS'
};

const RESIDUE_BUYER_DEMO = {
  id: 'buyer-cbg-501',
  role: 'residue_buyer',
  roles: ['residue_buyer'],
  name: 'Samrala Bio-CNG Plant Desk',
  emailOrPhone: '9876549999',
  password: 'password123',
  facilityName: 'Samrala Bio-CNG & CBG Energy Plant',
  facilityCode: 'CBG-PB-01',
  buyerCategory: 'CBG / Bio-CNG',
  location: 'Samrala Industrial Belt, Ludhiana, Punjab',
  state: 'Punjab',
  district: 'Ludhiana',
  avatarInitials: 'SB'
};

const INITIAL_DEMO_USERS = [KISAN_DEMO, SELLER_DEMO, CONSULTANT_DEMO, SERVICE_PROVIDER_DEMO, RESIDUE_BUYER_DEMO];

const usePersistentState = (key, initial) => {
  const [state, setState] = useState(() => {
    try { const saved = localStorage.getItem(key); 
      return saved ? JSON.parse(saved) : initial; }
    catch { return initial; }
  });
  useEffect(() => {
    try {
      if (state) localStorage.setItem(key, JSON.stringify(state));
      else localStorage.removeItem(key);
    } catch {}
  }, [key, state]);
  return [state, setState];
};

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = usePersistentState('agri_auth_user', null);
  const [registeredUsers, setRegisteredUsers] = useState(() => {
    try {
      const saved = localStorage.getItem('agri_registered_users');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const ids = new Set(parsed.map((u) => u.id));
          const missing = INITIAL_DEMO_USERS.filter((u) => !ids.has(u.id));
          return missing.length > 0 ? [...parsed, ...missing] : parsed;
        }
      }
    } catch {}
    return INITIAL_DEMO_USERS;
  });
  useEffect(() => {
    try {
      localStorage.setItem('agri_registered_users', JSON.stringify(registeredUsers));
    } catch {}
  }, [registeredUsers]);
  
  const [orders, setOrders] = usePersistentState('agri_orders_list', [
    { id: 'ORD-98214', productId: 'prod-1', productTitle: 'Certified Organic Sharbati Wheat (Grade A)', buyerName: 'Ramesh Kumar', buyerPhone: '9876501234', farmerName: 'Sardar Gurpreet Singh', quantity: 2, unit: 'Quintal', price: 2450, totalAmount: 4900, status: 'Dispatched to Mandi Hub', date: '20 Oct 2026' }
  ]);
  const [consultations, setConsultations] = usePersistentState('agri_consultation_tickets', [
    { id: 'KRISHI-ADV-81920', farmerName: 'Ramesh Kumar', phone: '9876501234', district: 'Ludhiana', state: 'Punjab', crop: 'Wheat', acres: '4.5', urgency: 'Medium Priority (24-48 hrs)', category: 'Soil Health & NPK Dosage', tier: 'Soil NPK + Fertilizer Scheduling', description: 'Noticing mild yellowing in leaf tips after second irrigation.', status: 'Report Ready', recommendation: 'Apply foliar spray of 1% urea + 0.5% zinc sulphate.', assignedConsultant: 'Dr. Ananya Sharma', acceptedBy: 'Dr. Ananya Sharma', date: '20 Oct 2026' }
  ]);
  const [cropHistory, setCropHistory] = usePersistentState('agri_crop_history', []);
  const [schemeApplications, setSchemeApplications] = usePersistentState('agri_scheme_applications', {});
  const [callbackRequests, setCallbackRequests] = usePersistentState('agri_callback_requests', []);
  const [farmNotes, setFarmNotes] = usePersistentState('agri_farm_notes', [
    {
      id: 'NOTE-101',
      title: 'Rabi Wheat Residue Plan (Samrala Block)',
      detail: 'Happy Seeder scheduled 3 days post-paddy harvest; retain straw mulch to preserve topsoil moisture.',
      date: '20 Oct 2026'
    }
  ]);
  const [residueDeals, setResidueDeals] = usePersistentState('agri_residue_deals', []);
  const [serviceBookings, setServiceBookings] = usePersistentState('agri_service_bookings', []);
  const [customServiceProviders, setCustomServiceProviders] = usePersistentState('agri_service_providers', []);

  // Strict Login checking both email/phone and password (supports 1 or 2 args)
  const login = (arg1, arg2) => {
    const payload = arg2 || arg1 || {};
    const { emailOrPhone, password } = payload;
    if (!emailOrPhone || !password) {
      throw new Error('Please enter both your email/phone and password.');
    }
    if (password.length < 4) {
      throw new Error('Password must be at least 4 characters.');
    }

    const cleanContact = emailOrPhone.trim().toLowerCase();
    const cleanPassword = password.trim();

    const matchedUser = registeredUsers.find(
      u => u.emailOrPhone.toLowerCase() === cleanContact
    );

    if (!matchedUser) {
      throw new Error('Account does not exist with this email or phone number. Please check your credentials or register.');
    }

    if (matchedUser.password !== cleanPassword) {
      throw new Error('Incorrect password. Please verify your credentials and try again.');
    }

    setCurrentUser(matchedUser);
    return matchedUser;
  };

  // Registration is strictly for Kisan profiles initially (supports 1 or 2 args)
  const register = (arg1, arg2) => {
    const details = arg2 || arg1 || {};
    const { name, emailOrPhone, password, districtBlock, primaryCrops, landSize } = details;
    if (!name || !emailOrPhone || !password) {
      throw new Error('Please fill in all mandatory fields including password.');
    }

    const cleanContact = emailOrPhone.trim().toLowerCase();
    if (registeredUsers.some(u => u.emailOrPhone.toLowerCase() === cleanContact)) {
      throw new Error('An account with this email or phone already exists. Please sign in.');
    }

    const newKisanUser = {
      id: `user-kisan-${Date.now()}`,
      role: 'kisan',
      roles: ['kisan'],
      name,
      emailOrPhone,
      password,
      districtBlock: districtBlock || 'Ludhiana Block',
      district: 'Ludhiana',
      state: 'Punjab',
      location: 'Ludhiana, Punjab',
      primaryCrops: primaryCrops || 'Wheat & Rice',
      landSize: landSize || '2.0',
      landArea: landSize || '2.0',
      avatarInitials: name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
    };

    const updatedRegistry = [...registeredUsers, newKisanUser];
    setRegisteredUsers(updatedRegistry);
    setCurrentUser(newKisanUser);
    return newKisanUser;
  };

  // Add Seller or Consultant role to existing profile from Profile page
  const addRoleToUser = (newRole, roleDetails) => {
    if (!currentUser) throw new Error('You must be logged in to add a role.');
    const targetRole = newRole === 'basic' ? 'kisan' : newRole;
    
    const currentRoles = currentUser.roles || [currentUser.role];
    if (currentRoles.includes(targetRole)) {
      throw new Error(`You already have a ${targetRole} profile registered.`);
    }

    const updatedRoles = [...currentRoles, targetRole];
    const updatedUser = {
      ...currentUser,
      ...roleDetails,
      roles: updatedRoles,
      // If adding consultant, ensure required specialty fields sync properly
      agronomicSpecialties: Array.isArray(roleDetails.specializations) 
        ? roleDetails.specializations.join(', ') 
        : roleDetails.specializations || currentUser.agronomicSpecialties
    };

    setCurrentUser(updatedUser);
    setRegisteredUsers(prev => prev.map(u => u.id === updatedUser.id ? updatedUser : u));
    return updatedUser;
  };

  const updateUserProfile = (fields) => {
    if (!currentUser) return;
    const updated = { ...currentUser, ...fields };
    setCurrentUser(updated);
    setRegisteredUsers(prev => prev.map(u => u.id === updated.id ? updated : u));
  };

  const logout = () => setCurrentUser(null);

  const loginSeller = ({ emailOrPhone, password, name, farmName, district, state }) => {
    const clean = (emailOrPhone || '').trim().toLowerCase();
    const existing = registeredUsers.find((u) => u.emailOrPhone?.toLowerCase() === clean);
    if (existing) {
      setCurrentUser(existing);
      return existing;
    }
    const sellerUser = {
      id: `seller-${Date.now()}`,
      role: 'seller',
      roles: ['kisan', 'seller'],
      name: name || 'Verified Farmer Seller',
      emailOrPhone: emailOrPhone.trim(),
      password,
      farmName: farmName || 'Green Valley Farm',
      businessName: farmName || 'Green Valley Farm',
      district: district || 'Bengaluru Rural',
      state: state || 'Karnataka',
      verifiedSeller: true,
      organicCertified: true,
      avatarInitials: (name || 'VS').slice(0, 2).toUpperCase()
    };
    setRegisteredUsers((prev) => [...prev, sellerUser]);
    setCurrentUser(sellerUser);
    return sellerUser;
  };

  const registerSeller = (details) => loginSeller(details);

  return (
    <AuthContext.Provider value={{
      currentUser, updateUserProfile, activeRole: currentUser?.role || 'kisan',
      login, register, addRoleToUser, logout, loginSeller, registerSeller,
      orders, recordOrder: (o) => setOrders(p => [{ id: 'ORD-' + Math.floor(10000 + Math.random() * 90000), date: 'Today', status: 'Placed', ...o }, ...p]),
      consultations, registeredConsultants: registeredUsers.filter(u => u.roles?.includes('consultant')),
      recordConsultation: (c) => setConsultations(p => [{
        id: 'KRISHI-ADV-' + Math.floor(100000 + Math.random() * 900000),
        date: 'Just now',
        status: c.assignedConsultant ? 'Scientist Assigned' : 'Submitted',
        thread: [
          {
            sender: c.farmerName || 'Farmer',
            role: 'Farmer',
            time: 'Just now',
            text: c.description
          }
        ],
        ...c
      }, ...p]),
      acceptConsultation: (id, name, consultantId) => setConsultations(p => p.map(t => t.id === id ? {
        ...t,
        status: 'Scientist Assigned',
        acceptedBy: name,
        assignedConsultant: name,
        assignedConsultantId: consultantId,
        thread: [...(t.thread || []), { sender: name, role: 'Agronomist', time: 'Just now', text: 'Case accepted and assigned for diagnostic review.' }]
      } : t)),
      declineConsultation: (id) => setConsultations(p => p.map(t => t.id === id ? { ...t, status: 'Declined', acceptedBy: null } : t)),
      respondToConsultation: (id, rec, cId, cName) => setConsultations(p => p.map(t => t.id === id ? {
        ...t,
        recommendation: rec,
        status: 'Follow-Up Due',
        assignedConsultantId: cId,
        assignedConsultant: cName,
        thread: [...(t.thread || []), { sender: cName || 'Agronomist', role: 'Agronomist', time: 'Just now', text: `Advisory Issued: ${rec}` }]
      } : t)),
      recordConsultationOutcome: (id, resolved, note) => setConsultations(p => p.map(t => t.id === id ? {
        ...t,
        status: resolved ? 'Resolved' : 'Follow-Up Due',
        outcomeResolved: resolved,
        outcomeNote: note,
        thread: [...(t.thread || []), {
          sender: t.farmerName || 'Farmer',
          role: '7-Day Check',
          time: 'Just now',
          text: resolved ? `7-Day Outcome: Issue resolved. ${note || ''}` : `7-Day Outcome: Needs follow-up. ${note || ''}`
        }]
      } : t)),
      addConsultationReply: (id, sender, role, text) => setConsultations(p => p.map(t => t.id === id ? {
        ...t,
        thread: [...(t.thread || []), { sender, role, time: 'Just now', text }]
      } : t)),
      updateOrderStatus: (id, status) => setOrders(p => p.map(o => o.id === id ? { ...o, status } : o)),
      cropHistory, addCropHistory: (c) => setCropHistory(p => [{ id: 'CYCLE-' + Date.now(), ...c }, ...p]),
      schemeApplications,
      updateSchemeStatus: (schemeId, status) => setSchemeApplications(prev => ({ ...prev, [schemeId]: status })),
      farmNotes,
      addFarmNote: (note) => setFarmNotes(p => [{ id: 'NOTE-' + Date.now(), date: 'Today', ...note }, ...p]),
      residueDeals,
      addResidueDeal: (deal) => setResidueDeals(p => [{ id: 'RES-' + Math.floor(1000 + Math.random() * 9000), status: 'Pickup Requested', date: 'Just now', ...deal }, ...p]),
      updateResidueDealStatus: (id, status) => setResidueDeals(p => p.map(d => d.id === id ? { ...d, status } : d)),
      serviceBookings,
      addServiceBooking: (booking) => setServiceBookings(p => [{ id: 'SRV-' + Math.floor(1000 + Math.random() * 9000), status: 'Slot Confirmed', date: 'Today', ...booking }, ...p]),
      customServiceProviders,
      addServiceProvider: (provider) => setCustomServiceProviders(p => [{
        id: 'srv-custom-' + Date.now(),
        hubBadge: 'VERIFIED OWNER FLEET',
        jobsCompleted: 1,
        rating: 5.0,
        imageUrl: 'https://images.unsplash.com/photo-1592878904946-b3cd8ae243d0?auto=format&fit=crop&w=600&q=80',
        ...provider
      }, ...p]),
      callbackRequests, requestCallback: (c) => setCallbackRequests(p => [{ id: 'IVR-' + Math.floor(10000 + Math.random() * 90000), timestamp: 'Just now', ...c }, ...p])
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};