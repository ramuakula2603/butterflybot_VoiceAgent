/**
 * TestConsole - Test voice agent with phone calls
 */

import React, { useState } from 'react';
import { API_BASE_URL } from '../utils/api';
import '../styles/TestConsole.css';

function TestConsole({ businessId }) {
  const [callState, setCallState] = useState('idle'); // idle, dialing, connected, recording
  const [phoneNumber, setPhoneNumber] = useState('');
  const [callDuration, setCallDuration] = useState(0);
  const [transcript, setTranscript] = useState('');

  const handleStartCall = async () => {
    if (!phoneNumber) {
      alert('Please enter a phone number');
      return;
    }

    setCallState('dialing');
    
    try {
      // This would call your API to start a call
      const response = await fetch(
        `${API_BASE_URL}/business/${businessId}/call/start`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            recipient_phone_number: phoneNumber,
            agent_id: 'test-agent-id',
            customer_name: 'Test Customer'
          })
        }
      );

      if (!response.ok) {
        throw new Error(`Call start failed with status ${response.status}`);
      }

      const data = await response.json();
      
      if (data.call_sid) {
        setCallState('connected');
        // Simulate call duration
        const timer = setInterval(() => {
          setCallDuration(prev => prev + 1);
        }, 1000);

        // Simulate recording
        setTimeout(() => {
          setCallState('idle');
          clearInterval(timer);
          setTranscript('Sample transcript from call...');
          setCallDuration(0);
        }, 10000); // 10 second demo
      }
    } catch (error) {
      console.error('Error starting call:', error);
      setCallState('idle');
      alert('Error starting call. Check your API server and base URL.');
    }
  };

  const handleEndCall = () => {
    setCallState('idle');
    setCallDuration(0);
  };

  const minutes = Math.floor(callDuration / 60);
  const seconds = callDuration % 60;

  return (
    <div className="test-console-container">
      <h1>Test Your Voice Agent</h1>
      <p className="subtitle">Make a test call to verify your agent is working correctly.</p>

      <div className="test-panel">
        <div className="dial-pad">
          <div className="phone-display">
            {callState === 'idle' ? (
              <input
                type="tel"
                placeholder="Enter phone number"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                className="phone-input"
              />
            ) : (
              <div className="call-info">
                <div className="phone-number">{phoneNumber}</div>
                <div className="call-status">{callState}</div>
                <div className="call-duration">
                  {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
                </div>
              </div>
            )}
          </div>

          <div className="call-buttons">
            {callState === 'idle' ? (
              <button className="btn-call" onClick={handleStartCall}>
                ☎️ Make Call
              </button>
            ) : (
              <button className="btn-hangup" onClick={handleEndCall}>
                📵 Hang Up
              </button>
            )}
          </div>
        </div>

        {transcript && (
          <div className="transcript-panel">
            <h3>Call Transcript</h3>
            <div className="transcript-text">
              {transcript}
            </div>
          </div>
        )}

        <div className="test-info">
          <h3>What the agent will do:</h3>
          <ul>
            <li>✓ Answer the call professionally</li>
            <li>✓ Understand what the customer needs</li>
            <li>✓ Collect relevant information</li>
            <li>✓ Create a lead record automatically</li>
            <li>✓ Store conversation details</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

export default TestConsole;
