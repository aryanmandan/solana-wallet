import React, { useState, useEffect } from 'react';
import { Wallet, Send } from 'lucide-react';

export default function App() {
  const [walletAddress, setWalletAddress] = useState(null);
  const [balance, setBalance] = useState(0);
  const [sendAddress, setSendAddress] = useState('');
  const [sendAmount, setSendAmount] = useState('');
  const [txStatus, setTxStatus] = useState('');
  const [solanaLoaded, setSolanaLoaded] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const loadSolana = async () => {
      try {
        if (window.solanaWeb3) {
          setSolanaLoaded(true);
          setLoading(false);
          return;
        }

        const script = document.createElement('script');
        script.src = 'https://unpkg.com/@solana/web3.js@1.87.6/lib/index.iife.min.js';
        script.async = false;

        script.onload = () => {
          if (mounted) {
            setTimeout(() => {
              if (window.solanaWeb3) {
                setSolanaLoaded(true);
                setTxStatus('Ready to use! 🚀');
                setTimeout(() => setTxStatus(''), 2000);
              }
              setLoading(false);
            }, 500);
          }
        };

        script.onerror = () => {
          if (mounted) {
            setTxStatus('Failed to load. Please refresh.');
            setLoading(false);
          }
        };

        document.head.appendChild(script);
      } catch (err) {
        setLoading(false);
      }
    };

    loadSolana();
    return () => { mounted = false; };
  }, []);

  const connectWallet = async () => {
    if (!solanaLoaded) {
      setTxStatus('Please wait for library to load...');
      return;
    }

    try {
      if (window.solana && window.solana.isPhantom) {
        const resp = await window.solana.connect();
        setWalletAddress(resp.publicKey.toString());
        setTxStatus('Wallet connected ✓');
        setTimeout(() => setTxStatus(''), 3000);
      } else {
        setTxStatus('Install Phantom Wallet');
      }
    } catch (err) {
      setTxStatus('Error: ' + err.message);
    }
  };

  const disconnectWallet = () => {
    if (window.solana) {
      window.solana.disconnect();
      setWalletAddress(null);
      setBalance(0);
      setTxStatus('Disconnected');
      setTimeout(() => setTxStatus(''), 2000);
    }
  };

  useEffect(() => {
    const fetchBalance = async () => {
      if (walletAddress && solanaLoaded && window.solanaWeb3) {
        try {
          const connection = new window.solanaWeb3.Connection(
            'https://api.devnet.solana.com', 'confirmed'
          );
          const pubKey = new window.solanaWeb3.PublicKey(walletAddress);
          const bal = await connection.getBalance(pubKey);
          setBalance(bal / 1e9);
        } catch (err) {}
      }
    };

    if (solanaLoaded) {
      fetchBalance();
      const interval = setInterval(fetchBalance, 10000);
      return () => clearInterval(interval);
    }
  }, [walletAddress, solanaLoaded]);

  const sendTransaction = async () => {
    if (!sendAddress || !sendAmount || !walletAddress) {
      setTxStatus('Fill all fields');
      return;
    }

    try {
      const connection = new window.solanaWeb3.Connection(
        'https://api.devnet.solana.com', 'confirmed'
      );

      const transaction = new window.solanaWeb3.Transaction().add(
        window.solanaWeb3.SystemProgram.transfer({
          fromPubkey: new window.solanaWeb3.PublicKey(walletAddress),
          toPubkey: new window.solanaWeb3.PublicKey(sendAddress),
          lamports: Math.floor(parseFloat(sendAmount) * 1e9),
        })
      );

      const { blockhash } = await connection.getLatestBlockhash('finalized');
      transaction.recentBlockhash = blockhash;
      transaction.feePayer = new window.solanaWeb3.PublicKey(walletAddress);

      setTxStatus('Approve in Phantom...');
      const signed = await window.solana.signTransaction(transaction);
      const signature = await connection.sendRawTransaction(signed.serialize());

      setTxStatus('Confirming...');
      await connection.confirmTransaction(signature, 'confirmed');
      setTxStatus(`Success! TX: ${signature}`);

      setSendAddress('');
      setSendAmount('');
    } catch (err) {
      setTxStatus('Error: ' + err.message);
    }
  };

  return (
    <div style={{ padding: 20, maxWidth: 720, margin: '0 auto', fontFamily: 'sans-serif' }}>
      <h1 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <Wallet /> Solana Wallet
      </h1>

      {!walletAddress ? (
        <button onClick={connectWallet} style={{ padding: '8px 16px', background: '#6b46c1', color: 'white', borderRadius: 10 }}>
          {loading ? 'Loading...' : 'Connect Wallet'}
        </button>
      ) : (
        <div>
          <p>Connected: {walletAddress}</p>
          <p>Balance: {balance} SOL</p>
          <button onClick={disconnectWallet} style={{ padding: '6px 12px', background: '#e53e3e', color: 'white', borderRadius: 8 }}>
            Disconnect
          </button>
        </div>
      )}

      <hr style={{ margin: '18px 0' }} />

      <h2 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <Send /> Send SOL
      </h2>
      <input placeholder="Recipient address" value={sendAddress} onChange={e => setSendAddress(e.target.value)} style={{ width: '100%', padding: 8, marginBottom: 8 }} />
      <input placeholder="Amount (SOL)" value={sendAmount} onChange={e => setSendAmount(e.target.value)} style={{ width: '100%', padding: 8, marginBottom: 8 }} />
      <button onClick={sendTransaction} style={{ padding: '8px 16px', background: '#2f855a', color: 'white', borderRadius: 8 }}>
        Send
      </button>
      <p style={{ marginTop: 12, color: '#2b6cb0' }}>{txStatus}</p>
    </div>
  );
}
