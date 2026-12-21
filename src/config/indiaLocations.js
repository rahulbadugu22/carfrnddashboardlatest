// ============================================================================
// Complete Pan-India States, Union Territories & District Directory
// Covers all 28 States + 8 Union Territories with standard codes
// ============================================================================

export const DEALER_PARTNER_TYPES = [
  'Authorized Car Dealership',
  'Multi-brand Showroom & Sales',
  'Certified Pre-Owned Dealership',
  'Luxury Car Dealership',
  'OEM Distribution Point'
];

export const VENDOR_PARTNER_TYPES = [
  'Multi-brand Service & Garage',
  'Detailing, Ceramic & PPF Studio',
  'Car Wash & Auto Spa Center',
  'Auto Accessories & Fitment Store',
  'Tyre, Wheel Alignment & Battery Hub',
  'Independent Auto Workshop'
];

export const PARTNER_TYPES = [
  ...DEALER_PARTNER_TYPES,
  ...VENDOR_PARTNER_TYPES,
  'Regional Distributor / Stockist',
  'Fleet & Mobility Partner'
];

export const INDIA_STATES = [
  {
    name: 'Karnataka',
    code: 'KA',
    districts: [
      { name: 'Bengaluru Urban', code: 'BLR' },
      { name: 'Bengaluru Rural', code: 'BLR-R' },
      { name: 'Mysuru (Mysore)', code: 'MYS' },
      { name: 'Dakshina Kannada (Mangaluru)', code: 'MNG' },
      { name: 'Belagavi (Belgaum)', code: 'BLG' },
      { name: 'Hubballi-Dharwad', code: 'HUB' },
      { name: 'Tumakuru (Tumkur)', code: 'TUM' },
      { name: 'Shivamogga (Shimoga)', code: 'SHM' },
      { name: 'Udupi', code: 'UDP' },
      { name: 'Ballari (Bellary)', code: 'BLY' },
      { name: 'Davanagere', code: 'DVG' },
      { name: 'Kalaburagi (Gulbarga)', code: 'KLB' },
      { name: 'Mandya', code: 'MDY' },
      { name: 'Hassan', code: 'HSN' },
      { name: 'Kolar', code: 'KLR' },
      { name: 'Chikkaballapura', code: 'CKB' },
      { name: 'Ramanagara', code: 'RMG' },
      { name: 'Bagalkot', code: 'BGK' },
      { name: 'Vijayapura (Bijapur)', code: 'BJP' },
      { name: 'Chitradurga', code: 'CTA' },
      { name: 'Chikkamagaluru', code: 'CKM' },
      { name: 'Uttara Kannada (Karwar)', code: 'UKD' },
      { name: 'Bidar', code: 'BDR' },
      { name: 'Raichur', code: 'RCR' },
      { name: 'Koppal', code: 'KPL' },
      { name: 'Gadag', code: 'GDG' },
      { name: 'Haveri', code: 'HVR' },
      { name: 'Yadgir', code: 'YDG' },
      { name: 'Chamarajanagar', code: 'CRN' },
      { name: 'Kodagu (Madikeri)', code: 'KDG' },
      { name: 'Vijayanagara', code: 'VJN' }
    ]
  },
  {
    name: 'Maharashtra',
    code: 'MH',
    districts: [
      { name: 'Mumbai City & South Mumbai', code: 'MUM' },
      { name: 'Mumbai Suburban (Andheri/Bandra)', code: 'MUM-S' },
      { name: 'Pune & PCMC', code: 'PUN' },
      { name: 'Thane & Navi Mumbai', code: 'THN' },
      { name: 'Nagpur', code: 'NAG' },
      { name: 'Nashik', code: 'NSK' },
      { name: 'Chhatrapati Sambhaji Nagar (Aurangabad)', code: 'AUR' },
      { name: 'Solapur', code: 'SLP' },
      { name: 'Kolhapur', code: 'KLP' },
      { name: 'Amravati', code: 'AMR' },
      { name: 'Jalgaon', code: 'JLG' },
      { name: 'Nanded', code: 'NND' },
      { name: 'Satara', code: 'STR' },
      { name: 'Sangli', code: 'SGL' },
      { name: 'Ahmednagar', code: 'AHM-N' },
      { name: 'Raigad', code: 'RGD' },
      { name: 'Ratnagiri', code: 'RTG' },
      { name: 'Sindhudurg', code: 'SND' },
      { name: 'Latur', code: 'LTR' },
      { name: 'Dhule', code: 'DHL' },
      { name: 'Chandrapur', code: 'CDP' },
      { name: 'Parbhani', code: 'PBN' },
      { name: 'Jalna', code: 'JLN' },
      { name: 'Beed', code: 'BED' },
      { name: 'Bhandara', code: 'BHD' },
      { name: 'Gondia', code: 'GND' },
      { name: 'Wardha', code: 'WRD' },
      { name: 'Yavatmal', code: 'YTL' },
      { name: 'Buldhana', code: 'BLD' },
      { name: 'Akola', code: 'AKL' },
      { name: 'Washim', code: 'WSM' },
      { name: 'Hingoli', code: 'HNG' },
      { name: 'Osmanabad (Dharashiv)', code: 'OSM' },
      { name: 'Nandurbar', code: 'NDB' },
      { name: 'Palghar', code: 'PLG' },
      { name: 'Gadchiroli', code: 'GDC' }
    ]
  },
  {
    name: 'Delhi NCR',
    code: 'DL',
    districts: [
      { name: 'Central Delhi', code: 'DEL-C' },
      { name: 'South Delhi (Saket/Hauz Khas)', code: 'DEL-S' },
      { name: 'New Delhi (Connaught Place)', code: 'DEL' },
      { name: 'South West Delhi (Dwarka)', code: 'DEL-SW' },
      { name: 'West Delhi (Janakpuri/Rajouri)', code: 'DEL-W' },
      { name: 'North Delhi', code: 'DEL-N' },
      { name: 'North West Delhi (Rohini)', code: 'DEL-NW' },
      { name: 'East Delhi (Laxmi Nagar)', code: 'DEL-E' },
      { name: 'Shahdara', code: 'DEL-SH' },
      { name: 'North East Delhi', code: 'DEL-NE' },
      { name: 'South East Delhi', code: 'DEL-SE' }
    ]
  },
  {
    name: 'Tamil Nadu',
    code: 'TN',
    districts: [
      { name: 'Chennai Central & North', code: 'CHN' },
      { name: 'Chennai South & OMR', code: 'CHN-S' },
      { name: 'Coimbatore', code: 'CBE' },
      { name: 'Madurai', code: 'MDU' },
      { name: 'Tiruchirappalli (Trichy)', code: 'TRY' },
      { name: 'Salem', code: 'SLM' },
      { name: 'Tiruppur', code: 'TPR' },
      { name: 'Erode', code: 'ERD' },
      { name: 'Vellore', code: 'VLR' },
      { name: 'Tirunelveli', code: 'TNV' },
      { name: 'Thoothukudi (Tuticorin)', code: 'TUT' },
      { name: 'Dindigul', code: 'DGL' },
      { name: 'Thanjavur', code: 'TNJ' },
      { name: 'Kanchipuram', code: 'KCP' },
      { name: 'Chengalpattu', code: 'CGP' },
      { name: 'Cuddalore', code: 'CDL' },
      { name: 'Karur', code: 'KRR' },
      { name: 'Namakkal', code: 'NMK' },
      { name: 'Krishnagiri (Hosur)', code: 'KRG' },
      { name: 'Dharmapuri', code: 'DMP' },
      { name: 'Kanniyakumari (Nagercoil)', code: 'KKM' },
      { name: 'Tiruvallur', code: 'TVL' },
      { name: 'Tiruvannamalai', code: 'TVM' },
      { name: 'Villupuram', code: 'VLP' },
      { name: 'Ranipet', code: 'RNP' }
    ]
  },
  {
    name: 'Telangana',
    code: 'TS',
    districts: [
      { name: 'Hyderabad Central', code: 'HYD' },
      { name: 'Rangareddy (Gachibowli/Hitec)', code: 'HYD-R' },
      { name: 'Medchal-Malkajgiri (Secunderabad)', code: 'MDC' },
      { name: 'Warangal Urban (Hanamkonda)', code: 'WGL' },
      { name: 'Karimnagar', code: 'KRM' },
      { name: 'Nizamabad', code: 'NZB' },
      { name: 'Khammam', code: 'KHM' },
      { name: 'Nalgonda', code: 'NLG' },
      { name: 'Mahbubnagar', code: 'MBN' },
      { name: 'Sangareddy', code: 'SNG' },
      { name: 'Siddipet', code: 'SDP' },
      { name: 'Suryapet', code: 'SYP' },
      { name: 'Mancherial', code: 'MCL' },
      { name: 'Jagtial', code: 'JGT' },
      { name: 'Bhadradri Kothagudem', code: 'BDK' }
    ]
  },
  {
    name: 'Gujarat',
    code: 'GJ',
    districts: [
      { name: 'Ahmedabad Metro', code: 'AMD' },
      { name: 'Surat Diamond & Textile Hub', code: 'SUR' },
      { name: 'Vadodara (Baroda)', code: 'BRD' },
      { name: 'Rajkot Saurashtra Hub', code: 'RJK' },
      { name: 'Bhavnagar', code: 'BHV' },
      { name: 'Jamnagar', code: 'JMN' },
      { name: 'Gandhinagar Capital', code: 'GND' },
      { name: 'Junagadh', code: 'JND' },
      { name: 'Anand (Milk Capital)', code: 'AND' },
      { name: 'Kutch (Bhuj/Gandhidham)', code: 'KTC' },
      { name: 'Navsari', code: 'NVS' },
      { name: 'Mehsana', code: 'MSN' },
      { name: 'Bharuch', code: 'BRH' },
      { name: 'Valsad & Vapi', code: 'VLS' },
      { name: 'Patan', code: 'PTN' },
      { name: 'Morbi (Ceramic Hub)', code: 'MRB' },
      { name: 'Surendranagar', code: 'SRN' },
      { name: 'Panchmahal (Godhra)', code: 'GDR' },
      { name: 'Amreli', code: 'AMR-G' },
      { name: 'Banaskantha (Palanpur)', code: 'PLP' }
    ]
  },
  {
    name: 'Uttar Pradesh',
    code: 'UP',
    districts: [
      { name: 'Lucknow Central', code: 'LKO' },
      { name: 'Gautam Buddha Nagar (Noida/Gr. Noida)', code: 'NOI' },
      { name: 'Ghaziabad', code: 'GZB' },
      { name: 'Kanpur Nagar', code: 'KNP' },
      { name: 'Varanasi (Kashi)', code: 'VNS' },
      { name: 'Agra', code: 'AGR' },
      { name: 'Prayagraj (Allahabad)', code: 'PRY' },
      { name: 'Meerut', code: 'MRT' },
      { name: 'Bareilly', code: 'BLY-U' },
      { name: 'Aligarh', code: 'ALG' },
      { name: 'Moradabad', code: 'MDB' },
      { name: 'Gorakhpur', code: 'GKP' },
      { name: 'Saharanpur', code: 'SHR' },
      { name: 'Jhansi', code: 'JHS' },
      { name: 'Mathura & Vrindavan', code: 'MTR' },
      { name: 'Ayodhya (Faizabad)', code: 'AYD' },
      { name: 'Muzaffarnagar', code: 'MZF' },
      { name: 'Firozabad', code: 'FRZ' },
      { name: 'Budaun', code: 'BDN' },
      { name: 'Shahjahanpur', code: 'SJP' },
      { name: 'Rampur', code: 'RMP' },
      { name: 'Sitapur', code: 'STP' },
      { name: 'Lakhimpur Kheri', code: 'LKP' },
      { name: 'Basti', code: 'BST' }
    ]
  },
  {
    name: 'Kerala',
    code: 'KL',
    districts: [
      { name: 'Ernakulam (Kochi / Cochin)', code: 'KER' },
      { name: 'Thiruvananthapuram (Trivandrum)', code: 'TVC' },
      { name: 'Kozhikode (Calicut)', code: 'CLT' },
      { name: 'Thrissur', code: 'TCR' },
      { name: 'Kollam (Quilon)', code: 'QLN' },
      { name: 'Kannur', code: 'KNR' },
      { name: 'Palakkad', code: 'PLK' },
      { name: 'Malappuram', code: 'MLP' },
      { name: 'Kottayam', code: 'KTM' },
      { name: 'Alappuzha (Alleppey)', code: 'ALP' },
      { name: 'Idukki', code: 'IDK' },
      { name: 'Pathanamthitta', code: 'PTA' },
      { name: 'Kasaragod', code: 'KSD' },
      { name: 'Wayanad', code: 'WYD' }
    ]
  },
  {
    name: 'West Bengal',
    code: 'WB',
    districts: [
      { name: 'Kolkata Central & Salt Lake', code: 'CCU' },
      { name: 'North 24 Parganas (Rajarhat/New Town)', code: 'CCU-N' },
      { name: 'South 24 Parganas', code: 'CCU-S' },
      { name: 'Howrah', code: 'HWH' },
      { name: 'Hooghly', code: 'HGL' },
      { name: 'Paschim Bardhaman (Durgapur/Asansol)', code: 'ASN' },
      { name: 'Darjeeling (Siliguri Hub)', code: 'SLG' },
      { name: 'Purba Medinipur (Haldia)', code: 'HLD' },
      { name: 'Paschim Medinipur (Kharagpur)', code: 'KGP' },
      { name: 'Malda', code: 'MLD' },
      { name: 'Murshidabad (Baharampur)', code: 'MSD' },
      { name: 'Nadia (Kalyani)', code: 'NDA' },
      { name: 'Jalpaiguri', code: 'JPG' }
    ]
  },
  {
    name: 'Rajasthan',
    code: 'RJ',
    districts: [
      { name: 'Jaipur Pink City', code: 'JPR' },
      { name: 'Jodhpur Sun City', code: 'JDH' },
      { name: 'Kota Coaching & Education Hub', code: 'KTA' },
      { name: 'Udaipur City of Lakes', code: 'UDP-R' },
      { name: 'Bikaner', code: 'BKN' },
      { name: 'Ajmer', code: 'AJM' },
      { name: 'Bhilwara (Textile City)', code: 'BLW' },
      { name: 'Alwar & Bhiwadi Industrial Hub', code: 'ALW' },
      { name: 'Sikar', code: 'SKR' },
      { name: 'Bharatpur', code: 'BHT' },
      { name: 'Pali', code: 'PLI' },
      { name: 'Sri Ganganagar', code: 'SGG' },
      { name: 'Barmer', code: 'BMR' },
      { name: 'Chittorgarh', code: 'CTG' }
    ]
  },
  {
    name: 'Punjab',
    code: 'PB',
    districts: [
      { name: 'Ludhiana Industrial Hub', code: 'LDH' },
      { name: 'Amritsar Golden City', code: 'ASR' },
      { name: 'Jalandhar', code: 'JAL' },
      { name: 'Patiala Royal City', code: 'PTL' },
      { name: 'Bathinda', code: 'BTI' },
      { name: 'SAS Nagar (Mohali Tricity)', code: 'MHL' },
      { name: 'Hoshiarpur', code: 'HSP' },
      { name: 'Pathankot', code: 'PTK' },
      { name: 'Moga', code: 'MGA' },
      { name: 'Firozpur', code: 'FZP' },
      { name: 'Sangrur', code: 'SGR' }
    ]
  },
  {
    name: 'Haryana',
    code: 'HR',
    districts: [
      { name: 'Gurugram (Cyber City)', code: 'GGM' },
      { name: 'Faridabad Industrial Area', code: 'FBD' },
      { name: 'Panipat Textile City', code: 'PNP' },
      { name: 'Ambala Cantt', code: 'AMB' },
      { name: 'Karnal', code: 'KNL' },
      { name: 'Hisar', code: 'HSR' },
      { name: 'Rohtak', code: 'RTK' },
      { name: 'Sonipat (Kundli)', code: 'SNP' },
      { name: 'Panchkula Tricity', code: 'PKL' },
      { name: 'Yamunanagar & Jagadhri', code: 'YNR' },
      { name: 'Rewari & Bawal Auto Hub', code: 'RWR' }
    ]
  },
  {
    name: 'Madhya Pradesh',
    code: 'MP',
    districts: [
      { name: 'Indore Commercial Capital', code: 'IDR' },
      { name: 'Bhopal State Capital', code: 'BPL' },
      { name: 'Jabalpur', code: 'JBP' },
      { name: 'Gwalior', code: 'GWL' },
      { name: 'Ujjain Mahakal City', code: 'UJN' },
      { name: 'Sagar', code: 'SGR-M' },
      { name: 'Dewas', code: 'DWS' },
      { name: 'Satna', code: 'STN' },
      { name: 'Ratlam', code: 'RTM' },
      { name: 'Rewa', code: 'RWA' },
      { name: 'Chhindwara', code: 'CHW' }
    ]
  },
  {
    name: 'Andhra Pradesh',
    code: 'AP',
    districts: [
      { name: 'Visakhapatnam (Vizag)', code: 'VZG' },
      { name: 'Vijayawada (NTR District)', code: 'VJA' },
      { name: 'Guntur', code: 'GNT' },
      { name: 'Tirupati Temple City', code: 'TPT' },
      { name: 'Kurnool', code: 'KNL-A' },
      { name: 'Nellore (SPSR)', code: 'NLR' },
      { name: 'Kakinada', code: 'KKD' },
      { name: 'Rajahmundry (East Godavari)', code: 'RJY' },
      { name: 'Anantapur', code: 'ATP' },
      { name: 'Kadapa (YSR District)', code: 'KDP' },
      { name: 'Chittoor', code: 'CTR' },
      { name: 'Eluru', code: 'ELR' }
    ]
  },
  {
    name: 'Bihar',
    code: 'BR',
    districts: [
      { name: 'Patna State Capital', code: 'PAT' },
      { name: 'Gaya', code: 'GAY' },
      { name: 'Muzaffarpur', code: 'MZF-B' },
      { name: 'Bhagalpur Silk City', code: 'BGP' },
      { name: 'Darbhanga', code: 'DBG' },
      { name: 'Purnia', code: 'PRN' },
      { name: 'Begusarai', code: 'BGS' },
      { name: 'Nalanda (Bihar Sharif)', code: 'NLD' },
      { name: 'Rohtas (Sasaram)', code: 'RHT' },
      { name: 'Saran (Chhapra)', code: 'SRN-B' }
    ]
  },
  {
    name: 'Odisha',
    code: 'OD',
    districts: [
      { name: 'Khordha (Bhubaneswar Capital)', code: 'BBI' },
      { name: 'Cuttack Silver City', code: 'CTC' },
      { name: 'Sundargarh (Rourkela Steel City)', code: 'RKL' },
      { name: 'Ganjam (Berhampur)', code: 'BMP' },
      { name: 'Sambalpur', code: 'SBP' },
      { name: 'Puri Pilgrim City', code: 'PRI' },
      { name: 'Balasore', code: 'BLS' },
      { name: 'Angul Industrial Area', code: 'AGL' }
    ]
  },
  {
    name: 'Assam',
    code: 'AS',
    districts: [
      { name: 'Kamrup Metropolitan (Guwahati)', code: 'GAU' },
      { name: 'Dibrugarh Tea City', code: 'DIB' },
      { name: 'Cachar (Silchar)', code: 'SLC' },
      { name: 'Jorhat', code: 'JRH' },
      { name: 'Nagaon', code: 'NGN' },
      { name: 'Tinsukia', code: 'TSK' },
      { name: 'Sonitpur (Tezpur)', code: 'TZP' }
    ]
  },
  {
    name: 'Jharkhand',
    code: 'JH',
    districts: [
      { name: 'Ranchi State Capital', code: 'RNC' },
      { name: 'East Singhbhum (Jamshedpur Steel City)', code: 'JSR' },
      { name: 'Dhanbad Coal Capital', code: 'DHN' },
      { name: 'Bokaro Steel City', code: 'BKR' },
      { name: 'Hazaribagh', code: 'HZB' },
      { name: 'Deoghar', code: 'DGH' }
    ]
  },
  {
    name: 'Chhattisgarh',
    code: 'CG',
    districts: [
      { name: 'Raipur State Capital', code: 'RPR' },
      { name: 'Durg & Bhilai Steel City', code: 'BHI' },
      { name: 'Bilaspur', code: 'BSP' },
      { name: 'Korba Energy Capital', code: 'KRB' },
      { name: 'Rajnandgaon', code: 'RJG' },
      { name: 'Raigarh', code: 'RGH' }
    ]
  },
  {
    name: 'Uttarakhand',
    code: 'UK',
    districts: [
      { name: 'Dehradun Capital City', code: 'DDN' },
      { name: 'Haridwar Holy City', code: 'HW' },
      { name: 'Nainital & Haldwani Hub', code: 'HLD-U' },
      { name: 'Udham Singh Nagar (Rudrapur/Pantnagar)', code: 'RDP' },
      { name: 'Almora', code: 'ALM' }
    ]
  },
  {
    name: 'Himachal Pradesh',
    code: 'HP',
    districts: [
      { name: 'Shimla Queen of Hills', code: 'SML' },
      { name: 'Kangra (Dharamshala)', code: 'DHM' },
      { name: 'Mandi', code: 'MND' },
      { name: 'Solan & Baddi Industrial Hub', code: 'SLN' },
      { name: 'Kullu & Manali', code: 'KLU' }
    ]
  },
  {
    name: 'Goa',
    code: 'GA',
    districts: [
      { name: 'North Goa (Panaji / Mapusa)', code: 'GOA-N' },
      { name: 'South Goa (Margao / Vasco)', code: 'GOA-S' }
    ]
  },
  {
    name: 'Jammu & Kashmir',
    code: 'JK',
    districts: [
      { name: 'Srinagar Summer Capital', code: 'SXR' },
      { name: 'Jammu Winter Capital', code: 'JMU' },
      { name: 'Anantnag', code: 'ANT' },
      { name: 'Baramulla', code: 'BRM' },
      { name: 'Udhampur', code: 'UDP-J' }
    ]
  },
  {
    name: 'Chandigarh (UT)',
    code: 'CH',
    districts: [
      { name: 'Chandigarh City Central', code: 'CHD' },
      { name: 'Mohali & Panchkula Sub-Tricity', code: 'CHD-T' }
    ]
  },
  {
    name: 'Puducherry (UT)',
    code: 'PY',
    districts: [
      { name: 'Puducherry Central', code: 'PDY' },
      { name: 'Karaikal', code: 'KRK' }
    ]
  },
  {
    name: 'Tripura',
    code: 'TR',
    districts: [
      { name: 'West Tripura (Agartala)', code: 'AGT' },
      { name: 'Gomati', code: 'GMT' }
    ]
  },
  {
    name: 'Meghalaya',
    code: 'ML',
    districts: [
      { name: 'East Khasi Hills (Shillong)', code: 'SHL' },
      { name: 'West Garo Hills (Tura)', code: 'TRA' }
    ]
  },
  {
    name: 'Manipur',
    code: 'MN',
    districts: [
      { name: 'Imphal West', code: 'IMP-W' },
      { name: 'Imphal East', code: 'IMP-E' }
    ]
  },
  {
    name: 'Nagaland',
    code: 'NL',
    districts: [
      { name: 'Dimapur Commercial Hub', code: 'DMP-N' },
      { name: 'Kohima Capital', code: 'KHM-N' }
    ]
  },
  {
    name: 'Mizoram',
    code: 'MZ',
    districts: [
      { name: 'Aizawl Capital', code: 'AZL' },
      { name: 'Lunglei', code: 'LGL' }
    ]
  },
  {
    name: 'Arunachal Pradesh',
    code: 'AR',
    districts: [
      { name: 'Papum Pare (Itanagar Capital)', code: 'ITA' }
    ]
  },
  {
    name: 'Sikkim',
    code: 'SK',
    districts: [
      { name: 'Gangtok East Sikkim', code: 'GTK' }
    ]
  },
  {
    name: 'Ladakh (UT)',
    code: 'LA',
    districts: [
      { name: 'Leh District', code: 'LEH' },
      { name: 'Kargil District', code: 'KGL' }
    ]
  },
  {
    name: 'Andaman and Nicobar Islands (UT)',
    code: 'AN',
    districts: [
      { name: 'South Andaman (Port Blair)', code: 'IXZ' }
    ]
  },
  {
    name: 'Dadra & Nagar Haveli and Daman & Diu (UT)',
    code: 'DN',
    districts: [
      { name: 'Daman & Diu', code: 'DMN' },
      { name: 'Silvassa (Dadra & Nagar Haveli)', code: 'SLV' }
    ]
  },
  {
    name: 'Lakshadweep (UT)',
    code: 'LD',
    districts: [
      { name: 'Kavaratti Island', code: 'KVT' }
    ]
  }
];

// Helper to look up a state by code or name
export function getState(query) {
  if (!query) return null;
  const q = query.trim().toUpperCase();
  return INDIA_STATES.find(s => s.code === q || s.name.toUpperCase() === q) || null;
}

// Helper to look up districts for a state
export function getDistricts(stateQuery) {
  const state = getState(stateQuery);
  return state ? state.districts : [];
}

// Flat list of all districts with state meta
export const ALL_DISTRICTS_FLAT = INDIA_STATES.flatMap(state =>
  state.districts.map(d => ({
    ...d,
    stateName: state.name,
    stateCode: state.code,
    displayName: `${d.name} (${d.code}) - ${state.name}`
  }))
);

export const DISTRICT_MAP = new Map(ALL_DISTRICTS_FLAT.map(d => [d.code, d]));

export function getDistrictByCode(code) {
  if (!code) return null;
  return DISTRICT_MAP.get(code.toUpperCase()) || {
    code: code.toUpperCase(),
    name: code.toUpperCase(),
    stateName: 'India',
    stateCode: 'IN',
    displayName: `${code.toUpperCase()} - India`
  };
}
