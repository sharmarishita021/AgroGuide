import React, { useState } from 'react';

const cropOptions = [
  'Wheat', 'Basmati Rice', 'Mustard', 'Moong Dal', 'Sugarcane', 
  'Cotton', 'Maize', 'Potato', 'Tomato', 'Soybean'
];

const symptomOptions = [
  'Yellowing leaves', 'Slow growth', 'Leaf curling', 'Brown leaf edges',
  'Purple/reddish leaves', 'Weak stems', 'Poor flowering', 
  'Poor fruit development', 'Wilting', 'Leaf spots'
];

const pesticideTypes = [
  'Insecticide', 'Fungicide', 'Herbicide', 'Combination / Other'
];

const quantityOptions = [
  'Less than 25 kg', '25–50 kg', '50–100 kg', 'More than 100 kg'
];

export default function DiagnosticSection() {
  const [crop, setCrop] = useState('');
  const [symptoms, setSymptoms] = useState([]);
  const [pesticideUsed, setPesticideUsed] = useState('No');
  const [pesticideType, setPesticideType] = useState('');
  const [organicFertilizer, setOrganicFertilizer] = useState('No');
  const [lastDate, setLastDate] = useState('');

  const initFert = { used: 'No', qty: '' };

  const [urea, setUrea] = useState({ ...initFert });
  const [nitrogen, setNitrogen] = useState({ ...initFert });
  const [dap, setDap] = useState({ ...initFert });
  const [mop, setMop] = useState({ ...initFert });
  const [sulphate, setSulphate] = useState({ ...initFert });

  const [validationMsg, setValidationMsg] = useState('');
  
  // --- NEW STATES FOR AI ---
  const [aiResult, setAiResult] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  const toggleSymptom = (sym) => {
    setSymptoms((prev) =>
      prev.includes(sym) ? prev.filter((s) => s !== sym) : [...prev, sym]
    );
  };

  const validate = () => {
    if (!crop) return 'Please select a crop.';
    if (symptoms.length === 0) return 'Select at least one symptom.';

    const fertGroups = [urea, nitrogen, dap, mop, sulphate];
    for (const fg of fertGroups) {
      if (fg.used === 'Yes' && !fg.qty) {
        return 'Select quantity for all selected fertilizers.';
      }
    }

    if (pesticideUsed === 'Yes' && !pesticideType) {
      return 'Please select the type of pesticide used.';
    }

    if (!lastDate) return 'Provide the last application date.';

    const selectedDate = new Date(lastDate + 'T00:00:00');
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (selectedDate > today) return 'Application date cannot be in the future.';

    return '';
  };

  // --- NEW AI ANALYZE FUNCTION ---
  const analyze = async () => {
    const msg = validate();

    if (msg) {
      setValidationMsg(msg);
      setAiResult(null);
      return;
    }

    setValidationMsg('');
    setIsLoading(true);
    setAiResult(null);

    const payload = {
      crop,
      symptoms,
      organicFertilizer,
      lastDate,
      fertilizerHistory: {
        Urea: urea,
        Nitrogen: nitrogen,
        DAP: dap,
        MOP: mop,
        Sulphate: sulphate
      },
      pesticideHistory: {
        used: pesticideUsed,
        type: pesticideType
      }
    };

    try {
      const response = await fetch('http://localhost:3000/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error('Failed to fetch analysis from server');
      }

      const data = await response.json();
      setAiResult(data);
    } catch (error) {
      console.error(error);
      setValidationMsg('An error occurred while analyzing. Make sure the backend is running.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="diagnostic-form">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          analyze();
        }}
      >
        <div className="diag-two-col">

          {/* LEFT COLUMN */}
          <div className="diag-col diag-col--left">
            <fieldset className="diag-fieldset">
              <legend>Crop Information</legend>
              <label htmlFor="crop-select">Crop</label>
              <select
                id="crop-select"
                value={crop}
                onChange={(e) => setCrop(e.target.value)}
              >
                <option value="">-- Select Crop --</option>
                {cropOptions.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>

              <div className="symptom-options">
                <span>Symptoms (choose all that apply):</span>
                {symptomOptions.map((sym) => (
                  <label key={sym}>
                    <input
                      type="checkbox"
                      checked={symptoms.includes(sym)}
                      onChange={() => toggleSymptom(sym)}
                    />
                    {sym}
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset className="diag-fieldset">
              <legend>Previous Chemical Use</legend>
              <label>Previous pesticide used?</label>
              <div className="diag-radio-row">
                <label>
                  <input
                    type="radio" name="pesticideUsed" value="Yes"
                    checked={pesticideUsed === 'Yes'}
                    onChange={(e) => { setPesticideUsed(e.target.value); setPesticideType(''); }}
                  /> Yes
                </label>
                <label>
                  <input
                    type="radio" name="pesticideUsed" value="No"
                    checked={pesticideUsed === 'No'}
                    onChange={(e) => { setPesticideUsed(e.target.value); setPesticideType(''); }}
                  /> No
                </label>
              </div>

              {pesticideUsed === 'Yes' && (
                <>
                  <label htmlFor="pest-type">Type of pesticide used</label>
                  <select
                    id="pest-type" value={pesticideType}
                    onChange={(e) => setPesticideType(e.target.value)}
                  >
                    <option value="">-- Select Type --</option>
                    {pesticideTypes.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </>
              )}
            </fieldset>

            <fieldset className="diag-fieldset">
              <legend>Organic Fertilizer</legend>
              <label>Organic fertilizer used?</label>
              <div className="diag-radio-row">
                <label>
                  <input
                    type="radio" name="organicFertilizer" value="Yes"
                    checked={organicFertilizer === 'Yes'}
                    onChange={(e) => setOrganicFertilizer(e.target.value)}
                  /> Yes
                </label>
                <label>
                  <input
                    type="radio" name="organicFertilizer" value="No"
                    checked={organicFertilizer === 'No'}
                    onChange={(e) => setOrganicFertilizer(e.target.value)}
                  /> No
                </label>
              </div>
            </fieldset>
          </div>

          {/* RIGHT COLUMN */}
          <div className="diag-col diag-col--right">
            <fieldset className="diag-fieldset">
              <legend>Nutrient / Fertilizer History</legend>
              {[
                { name: 'Urea', state: urea, setState: setUrea },
                { name: 'Nitrogen', state: nitrogen, setState: setNitrogen },
                { name: 'DAP / Phosphate', state: dap, setState: setDap },
                { name: 'MOP / Potassium', state: mop, setState: setMop },
                { name: 'Sulphate', state: sulphate, setState: setSulphate },
              ].map((f) => (
                <div className="fertilizer-group" key={f.name}>
                  <label>{f.name} used?</label>
                  <div className="diag-radio-row">
                    <label>
                      <input
                        type="radio" name={`${f.name}-used`} value="Yes"
                        checked={f.state.used === 'Yes'}
                        onChange={(e) => f.setState({ used: e.target.value, qty: '' })}
                      /> Yes
                    </label>
                    <label>
                      <input
                        type="radio" name={`${f.name}-used`} value="No"
                        checked={f.state.used === 'No'}
                        onChange={(e) => f.setState({ used: e.target.value, qty: '' })}
                      /> No
                    </label>
                  </div>

                  {f.state.used === 'Yes' && (
                    <select
                      value={f.state.qty}
                      onChange={(e) => f.setState({ ...f.state, qty: e.target.value })}
                    >
                      <option value="">-- Select Quantity --</option>
                      {quantityOptions.map((q) => (
                        <option key={q} value={q}>{q}</option>
                      ))}
                    </select>
                  )}
                </div>
              ))}
            </fieldset>

            <fieldset className="diag-fieldset">
              <legend>Application History</legend>
              <label htmlFor="last-date">Last fertilizer/pesticide application date</label>
              <input
                type="date" id="last-date" value={lastDate}
                onChange={(e) => setLastDate(e.target.value)}
              />
            </fieldset>
          </div>
        </div>

        {validationMsg && (
          <div className="validation-msg" style={{ color: 'red', margin: '10px 0' }}>
            {validationMsg}
          </div>
        )}

        <button 
          type="submit" 
          className="analyze-btn" 
          disabled={isLoading}
        >
          {isLoading ? 'Analyzing...' : 'Analyze'}
        </button>
      </form>

      {/* --- NEW AI RESULTS SECTION --- */}
      {aiResult && (
        <div className="result-section">
          <div className="result-card" style={{ borderLeft: '4px solid #4CAF50', paddingLeft: '15px', marginBottom: '15px' }}>
            <h4>AI Diagnosis</h4>
            <p>{aiResult.diagnosis}</p>
          </div>

          <div className="result-card" style={{ borderLeft: '4px solid #2196F3', paddingLeft: '15px', marginBottom: '15px' }}>
            <h4>Recommended N-P-K Dosage</h4>
            <ul>
              <li><strong>Nitrogen (N):</strong> {aiResult.recommendedN}</li>
              <li><strong>Phosphorus (P):</strong> {aiResult.recommendedP}</li>
              <li><strong>Potassium (K):</strong> {aiResult.recommendedK}</li>
            </ul>
          </div>

          <div className="result-card" style={{ borderLeft: '4px solid #FF9800', paddingLeft: '15px' }}>
            <h4>Additional Advice</h4>
            <p>{aiResult.additionalAdvice}</p>
          </div>

          <div className="disclaimer" style={{ marginTop: '20px', fontSize: '0.9em', color: '#666' }}>
            <em>
              AI-generated suggestions. Please consult a local agronomist or perform a soil test before applying chemicals.
            </em>
          </div>
        </div>
      )}
    </div>
  );
}