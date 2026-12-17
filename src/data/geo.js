// Countries we deliver to, their states, a few big cities to pick from, and the
// shape of their postcodes. Shared by the checkout and the server, so both check the same way.

export const countries = [
  ['US', 'United States'], ['IN', 'India'], ['GB', 'United Kingdom'], ['AU', 'Australia'], ['CA', 'Canada'], ['AE', 'United Arab Emirates'],
  ['NZ', 'New Zealand'], ['SG', 'Singapore'], ['IE', 'Ireland'], ['DE', 'Germany'], ['FR', 'France'], ['IT', 'Italy'], ['ES', 'Spain'], ['NL', 'Netherlands'],
  ['BE', 'Belgium'], ['AT', 'Austria'], ['CH', 'Switzerland'], ['PT', 'Portugal'], ['DK', 'Denmark'], ['SE', 'Sweden'], ['NO', 'Norway'], ['FI', 'Finland'],
  ['PL', 'Poland'], ['CZ', 'Czechia'], ['GR', 'Greece'], ['LU', 'Luxembourg'], ['SA', 'Saudi Arabia'], ['QA', 'Qatar'], ['KW', 'Kuwait'], ['BH', 'Bahrain'], ['OM', 'Oman'],
  ['MY', 'Malaysia'], ['HK', 'Hong Kong'], ['JP', 'Japan'], ['ZA', 'South Africa'],
];
export const countryName = Object.fromEntries(countries);

// [label, required, list]
export const regions = {
  IN: ['State', true, ['Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chandigarh', 'Chhattisgarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Puducherry', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal']],
  US: ['State', true, ['Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California', 'Colorado', 'Connecticut', 'Delaware', 'District of Columbia', 'Florida', 'Georgia', 'Hawaii', 'Idaho', 'Illinois', 'Indiana', 'Iowa', 'Kansas', 'Kentucky', 'Louisiana', 'Maine', 'Maryland', 'Massachusetts', 'Michigan', 'Minnesota', 'Mississippi', 'Missouri', 'Montana', 'Nebraska', 'Nevada', 'New Hampshire', 'New Jersey', 'New Mexico', 'New York', 'North Carolina', 'North Dakota', 'Ohio', 'Oklahoma', 'Oregon', 'Pennsylvania', 'Rhode Island', 'South Carolina', 'South Dakota', 'Tennessee', 'Texas', 'Utah', 'Vermont', 'Virginia', 'Washington', 'West Virginia', 'Wisconsin', 'Wyoming', 'Puerto Rico']],
  AU: ['State or territory', true, ['Australian Capital Territory', 'New South Wales', 'Northern Territory', 'Queensland', 'South Australia', 'Tasmania', 'Victoria', 'Western Australia']],
  CA: ['Province', true, ['Alberta', 'British Columbia', 'Manitoba', 'New Brunswick', 'Newfoundland and Labrador', 'Northwest Territories', 'Nova Scotia', 'Nunavut', 'Ontario', 'Prince Edward Island', 'Quebec', 'Saskatchewan', 'Yukon']],
  AE: ['Emirate', true, ['Abu Dhabi', 'Ajman', 'Dubai', 'Fujairah', 'Ras Al Khaimah', 'Sharjah', 'Umm Al Quwain']],
  GB: ['Nation', false, ['England', 'Scotland', 'Wales', 'Northern Ireland']],
  NZ: ['Region', false, ['Auckland', 'Bay of Plenty', 'Canterbury', 'Gisborne', "Hawke's Bay", 'Manawatu-Whanganui', 'Marlborough', 'Nelson', 'Northland', 'Otago', 'Southland', 'Taranaki', 'Tasman', 'Waikato', 'Wellington', 'West Coast']],
  MY: ['State', true, ['Johor', 'Kedah', 'Kelantan', 'Kuala Lumpur', 'Labuan', 'Malacca', 'Negeri Sembilan', 'Pahang', 'Penang', 'Perak', 'Perlis', 'Putrajaya', 'Sabah', 'Sarawak', 'Selangor', 'Terengganu']],
};

// Big cities to pick from. Any other city can be typed in.
export const cities = {
  IN: {
    'Andhra Pradesh': ['Visakhapatnam', 'Vijayawada', 'Guntur', 'Nellore', 'Tirupati', 'Kakinada'], 'Assam': ['Guwahati', 'Silchar', 'Dibrugarh', 'Jorhat'], 'Bihar': ['Patna', 'Gaya', 'Bhagalpur', 'Muzaffarpur'],
    'Chandigarh': ['Chandigarh'], 'Chhattisgarh': ['Raipur', 'Bhilai', 'Bilaspur', 'Durg'], 'Delhi': ['New Delhi', 'Delhi'], 'Goa': ['Panaji', 'Margao', 'Vasco da Gama', 'Mapusa'],
    'Gujarat': ['Ahmedabad', 'Surat', 'Vadodara', 'Rajkot', 'Gandhinagar', 'Bhavnagar', 'Jamnagar'], 'Haryana': ['Gurugram', 'Faridabad', 'Panipat', 'Ambala', 'Karnal', 'Hisar', 'Rohtak', 'Sonipat'],
    'Himachal Pradesh': ['Shimla', 'Dharamshala', 'Solan', 'Mandi'], 'Jammu and Kashmir': ['Srinagar', 'Jammu'], 'Jharkhand': ['Ranchi', 'Jamshedpur', 'Dhanbad', 'Bokaro'],
    'Karnataka': ['Bengaluru', 'Mysuru', 'Mangaluru', 'Hubballi', 'Belagavi'], 'Kerala': ['Kochi', 'Thiruvananthapuram', 'Kozhikode', 'Thrissur', 'Kannur'],
    'Madhya Pradesh': ['Indore', 'Bhopal', 'Jabalpur', 'Gwalior', 'Ujjain'], 'Maharashtra': ['Mumbai', 'Pune', 'Nagpur', 'Thane', 'Nashik', 'Navi Mumbai', 'Aurangabad', 'Kolhapur'],
    'Odisha': ['Bhubaneswar', 'Cuttack', 'Rourkela', 'Puri'], 'Puducherry': ['Puducherry'], 'Punjab': ['Ludhiana', 'Amritsar', 'Jalandhar', 'Patiala', 'Mohali', 'Bathinda'],
    'Rajasthan': ['Jaipur', 'Jodhpur', 'Udaipur', 'Kota', 'Ajmer', 'Bikaner'], 'Tamil Nadu': ['Chennai', 'Coimbatore', 'Madurai', 'Tiruchirappalli', 'Salem', 'Tiruppur'],
    'Telangana': ['Hyderabad', 'Warangal', 'Karimnagar', 'Nizamabad'], 'Uttar Pradesh': ['Lucknow', 'Noida', 'Ghaziabad', 'Kanpur', 'Agra', 'Varanasi', 'Prayagraj', 'Meerut', 'Greater Noida'],
    'Uttarakhand': ['Dehradun', 'Haridwar', 'Haldwani', 'Rishikesh'], 'West Bengal': ['Kolkata', 'Howrah', 'Durgapur', 'Siliguri', 'Asansol'],
  },
  US: {
    'Arizona': ['Phoenix', 'Tucson', 'Scottsdale', 'Mesa'], 'California': ['Los Angeles', 'San Francisco', 'San Diego', 'San Jose', 'Sacramento', 'Irvine', 'Oakland', 'Fremont'],
    'Colorado': ['Denver', 'Colorado Springs', 'Boulder'], 'District of Columbia': ['Washington'], 'Florida': ['Miami', 'Orlando', 'Tampa', 'Jacksonville'], 'Georgia': ['Atlanta', 'Savannah'],
    'Illinois': ['Chicago', 'Naperville', 'Springfield'], 'Massachusetts': ['Boston', 'Cambridge', 'Worcester'], 'Michigan': ['Detroit', 'Ann Arbor', 'Grand Rapids'],
    'New Jersey': ['Jersey City', 'Newark', 'Edison', 'Hoboken'], 'New York': ['New York', 'Brooklyn', 'Buffalo', 'Rochester', 'Albany'], 'North Carolina': ['Charlotte', 'Raleigh', 'Durham'],
    'Ohio': ['Columbus', 'Cleveland', 'Cincinnati'], 'Oregon': ['Portland', 'Eugene'], 'Pennsylvania': ['Philadelphia', 'Pittsburgh'], 'Texas': ['Houston', 'Dallas', 'Austin', 'San Antonio', 'Fort Worth', 'Plano'],
    'Virginia': ['Virginia Beach', 'Richmond', 'Arlington'], 'Washington': ['Seattle', 'Bellevue', 'Redmond', 'Spokane'],
  },
  AU: {
    'Australian Capital Territory': ['Canberra'], 'New South Wales': ['Sydney', 'Newcastle', 'Wollongong'], 'Northern Territory': ['Darwin', 'Alice Springs'], 'Queensland': ['Brisbane', 'Gold Coast', 'Sunshine Coast', 'Cairns', 'Townsville'],
    'South Australia': ['Adelaide'], 'Tasmania': ['Hobart', 'Launceston'], 'Victoria': ['Melbourne', 'Geelong', 'Ballarat'], 'Western Australia': ['Perth', 'Fremantle'],
  },
  CA: { 'Alberta': ['Calgary', 'Edmonton'], 'British Columbia': ['Vancouver', 'Victoria', 'Surrey'], 'Ontario': ['Toronto', 'Ottawa', 'Mississauga', 'Brampton', 'Hamilton'], 'Quebec': ['Montreal', 'Quebec City', 'Laval'], 'Manitoba': ['Winnipeg'], 'Saskatchewan': ['Saskatoon', 'Regina'], 'Nova Scotia': ['Halifax'] },
  AE: { 'Abu Dhabi': ['Abu Dhabi', 'Al Ain'], 'Dubai': ['Dubai'], 'Sharjah': ['Sharjah'], 'Ajman': ['Ajman'], 'Ras Al Khaimah': ['Ras Al Khaimah'], 'Fujairah': ['Fujairah'], 'Umm Al Quwain': ['Umm Al Quwain'] },
  GB: { England: ['London', 'Manchester', 'Birmingham', 'Leeds', 'Liverpool', 'Bristol', 'Leicester', 'Nottingham'], Scotland: ['Edinburgh', 'Glasgow', 'Aberdeen'], Wales: ['Cardiff', 'Swansea'], 'Northern Ireland': ['Belfast'] },
  SG: { '': ['Singapore'] }, HK: { '': ['Hong Kong'] },
};
export const cityList = (code, region) => cities[code]?.[region ?? ''] ?? Object.values(cities[code] ?? {}).flat();

// [label, pattern, example]. A country not listed takes any postcode of up to 10 characters.
export const postcodes = {
  IN: ['PIN code', /^[1-9]\d{5}$/, '110001'],
  US: ['ZIP code', /^\d{5}(-\d{4})?$/, '10001'],
  AU: ['Postcode', /^\d{4}$/, '2000'],
  NZ: ['Postcode', /^\d{4}$/, '1010'],
  CA: ['Postal code', /^[A-Za-z]\d[A-Za-z] ?\d[A-Za-z]\d$/, 'K1A 0B1'],
  GB: ['Postcode', /^[A-Za-z]{1,2}\d[A-Za-z\d]? ?\d[A-Za-z]{2}$/, 'SW1A 1AA'],
  IE: ['Eircode', /^[A-Za-z]\d[\dWw] ?[A-Za-z\d]{4}$/, 'D02 X285'],
  SG: ['Postal code', /^\d{6}$/, '018956'],
  DE: ['Postcode', /^\d{5}$/, '10115'], FR: ['Postcode', /^\d{5}$/, '75001'], IT: ['Postcode', /^\d{5}$/, '00184'], ES: ['Postcode', /^\d{5}$/, '28001'], FI: ['Postcode', /^\d{5}$/, '00100'],
  MY: ['Postcode', /^\d{5}$/, '50000'], SA: ['Postcode', /^\d{5}(-\d{4})?$/, '11564'], GR: ['Postcode', /^\d{3} ?\d{2}$/, '105 57'], SE: ['Postcode', /^\d{3} ?\d{2}$/, '111 22'], CZ: ['Postcode', /^\d{3} ?\d{2}$/, '110 00'],
  NL: ['Postcode', /^\d{4} ?[A-Za-z]{2}$/, '1011 AB'], BE: ['Postcode', /^\d{4}$/, '1000'], AT: ['Postcode', /^\d{4}$/, '1010'], CH: ['Postcode', /^\d{4}$/, '8001'], DK: ['Postcode', /^\d{4}$/, '1050'], NO: ['Postcode', /^\d{4}$/, '0150'],
  LU: ['Postcode', /^\d{4}$/, '1009'], ZA: ['Postcode', /^\d{4}$/, '2000'], PT: ['Postcode', /^\d{4}-\d{3}$/, '1100-148'], PL: ['Postcode', /^\d{2}-\d{3}$/, '00-001'], JP: ['Postcode', /^\d{3}-?\d{4}$/, '100-0001'],
  // no postcodes in common use
  AE: ['Postcode', null, ''], HK: ['Postcode', null, ''], QA: ['Postcode', null, ''],
};
export const postcodeRule = (code) => postcodes[code] ?? ['Postcode', /^[A-Za-z\d][A-Za-z\d \-]{1,9}$/, ''];

export const dialCodes = { US: '+1', CA: '+1', IN: '+91', GB: '+44', AU: '+61', AE: '+971', NZ: '+64', SG: '+65', IE: '+353', DE: '+49', FR: '+33', IT: '+39', ES: '+34', NL: '+31', BE: '+32', AT: '+43', CH: '+41', PT: '+351', DK: '+45', SE: '+46', NO: '+47', FI: '+358', PL: '+48', CZ: '+420', GR: '+30', LU: '+352', SA: '+966', QA: '+974', KW: '+965', BH: '+973', OM: '+968', MY: '+60', HK: '+852', JP: '+81', ZA: '+27' };
