
import { useEffect, useRef, useState } from "react";
import "./App.css";
const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  "https://dellivery-ndr-rescue-fvj0.onrender.com";

function App() {
  const [records, setRecords] = useState([]);
  const [totalRecords, setTotalRecords] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [reason, setReason] = useState("");
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [summary, setSummary] = useState({
    total: 0,
    refused: 0,
    address: 0,
    cod: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  // Customer chat state
  const [sessionId, setSessionId] = useState(() => `chat-${Date.now()}`);
  const [selectedShipment, setSelectedShipment] = useState(null);
const [chatMessages, setChatMessages] = useState([
  {
    sender: "agent",
    text: "Hello! Welcome to Dellivery. How can I help you with your delivery today?",
  },
]);

const [chatInput, setChatInput] = useState("");
const [chatLoading, setChatLoading] = useState(false);
// Operations dashboard state
const [handoffs, setHandoffs] = useState([]);
const [handoffLoading, setHandoffLoading] = useState(false);
const [handoffError, setHandoffError] = useState("");
const reminderShown = useRef(false);
const handoffShown = useRef(false);
// Check for automatic reminders and operations handoff
useEffect(() => {
  const checkSessionStatus = async () => {
    try {
      const response = await fetch(
        `${API_BASE_URL}/api/agent/session/${sessionId}`
      );

      if (!response.ok) return;

      const data = await response.json();

      if (data.reminderRequired && !reminderShown.current) {
        reminderShown.current = true;

        setChatMessages((prev) => [
          ...prev,
          {
            sender: "agent",
            text: "Just checking in! Do you still need help with your delivery?",
          },
        ]);
      }

      if (data.handoffRequired && !handoffShown.current) {
        handoffShown.current = true;

        setChatMessages((prev) => [
          ...prev,
          {
            sender: "agent",
            text: "We haven't received your response. Your conversation has been referred to our operations team for further assistance.",
          },
        ]);
      }
    } catch (error) {
      console.error("Session status check failed:", error);
    }
  };

  const intervalId = setInterval(checkSessionStatus, 3000);

  return () => clearInterval(intervalId);
}, [sessionId]);

  useEffect(() => {
    fetch(`${API_BASE_URL}/api/ndr?limit=2000`)
      .then((response) => {
        if (!response.ok) {
          throw new Error("Failed to fetch summary");
        }
        return response.json();
      })
      .then((data) => {
        const allRecords = data.records;

        setSummary({
          total: data.totalRecords,
          refused: allRecords.filter(
            (r) => r.reason_code === "CUSTOMER_REFUSED"
          ).length,
          address: allRecords.filter(
            (r) => r.reason_code === "ADDRESS_ISSUE"
          ).length,
          cod: allRecords.filter(
            (r) => r.reason_code === "COD_NOT_READY"
          ).length,
        });
      })
      .catch((err) => setError(err.message));
  }, []);
// Fetch operations handoff records
useEffect(() => {
  const fetchHandoffs = async () => {
    setHandoffLoading(true);
    setHandoffError("");

    try {
      const response = await fetch(
       `${API_BASE_URL}/api/operations/handoffs`
      );

      if (!response.ok) {
        throw new Error("Failed to fetch operations handoffs");
      }

      const data = await response.json();

      setHandoffs(data.handoffs || []);
    } catch (error) {
      setHandoffError(error.message);
    } finally {
      setHandoffLoading(false);
    }
  };

  fetchHandoffs();

  const intervalId = setInterval(fetchHandoffs, 5000);

  return () => clearInterval(intervalId);
}, []);
  useEffect(() => {
    setLoading(true);
    setError("");

 const params = new URLSearchParams({
  page,
  limit: 20,
});

if (reason) {
  params.set("reason", reason);
}

if (search) {
  params.set("search", search);
}

const url = `${API_BASE_URL}/api/ndr?${params.toString()}`;
    fetch(url)
      .then((response) => {
        if (!response.ok) {
          throw new Error("Failed to fetch NDR records");
        }
        return response.json();
      })
      .then((data) => {
        setRecords(data.records);
setTotalRecords(data.totalRecords);
setTotalPages(data.totalPages);
setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
 }, [reason, page, search]);

  // Send customer message to backend agent
  const sendMessage = async () => {
    if (!chatInput.trim() || chatLoading) return;

    const customerMessage = chatInput.trim();

    setChatMessages((prev) => [
      ...prev,
      { sender: "customer", text: customerMessage },
    ]);

    setChatInput("");
    setChatLoading(true);

    try {
      console.log("Selected shipment:", selectedShipment);
console.log("Selected AWB:", selectedShipment?.awb);
      const response = await fetch(
  `${API_BASE_URL}/api/agent/message`,
  { method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
        body: JSON.stringify({
  message: customerMessage,
  sessionId: sessionId,
  awb: selectedShipment?.awb,
}),
        }
      );

      if (!response.ok) {
        throw new Error("Agent request failed");
      }

      const data = await response.json();

      setChatMessages((prev) => [
        ...prev,
        { sender: "agent", text: data.agentReply },
      ]);
    } catch (error) {
      setChatMessages((prev) => [
        ...prev,
        {
          sender: "agent",
          text: "Sorry, something went wrong. Please try again.",
        },
      ]);
    } finally {
      setChatLoading(false);
    }
  };
  // Resolve an operations handoff
  const handleResolveHandoff = async (sessionId) => {
    try {
      const response = await fetch(
  `${API_BASE_URL}/api/operations/handoffs/${encodeURIComponent(sessionId)}/resolve`,
  {
    method: "PATCH",
  }
);

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to resolve handoff");
      }

      setHandoffs((previousHandoffs) =>
        previousHandoffs.map((handoff) =>
          handoff.sessionId === sessionId
            ? { ...handoff, status: "Resolved" }
            : handoff
        )
      );
    } catch (error) {
      setHandoffError(error.message);
    }
  };

  return (
    <div className="app">
      <h1>Dellivery NDR Rescue</h1>
      <p className="subtitle">Non-Delivery Report Dashboard</p>

      <div className="dashboard-cards">
        <div className="summary-card">
          <h3>Total NDR Records</h3>
          <p>{summary.total}</p>
        </div>

        <div className="summary-card">
          <h3>Customer Refused</h3>
          <p>{summary.refused}</p>
        </div>

        <div className="summary-card">
          <h3>Address Issues</h3>
          <p>{summary.address}</p>
        </div>

        <div className="summary-card">
          <h3>COD Not Ready</h3>
          <p>{summary.cod}</p>
        </div>
      </div>

      <div className="filter-section">
        <label htmlFor="reason">Filter by failure reason: </label>

        <select
          id="reason"
          value={reason}
         onChange={(e) => {
  setReason(e.target.value);
  setPage(1);
}}
        >
          <option value="">All Reasons (First 20)</option>
          <option value="CUSTOMER_NOT_REACHABLE">Customer Not Reachable</option>
          <option value="COD_NOT_READY">COD Not Ready</option>
          <option value="CUSTOMER_REFUSED">Customer Refused</option>
          <option value="FUTURE_DELIVERY_REQUESTED">
            Future Delivery Requested
          </option>
          <option value="ADDRESS_ISSUE">Address Issue</option>
        </select>
      </div>
     <div className="search-section">
  <input
    type="text"
    placeholder="Search by NDR ID, AWB or Brand..."
    value={search}
    onChange={(e) => {
      setSearch(e.target.value);
      setPage(1);
    }}
  />

  <button onClick={() => {
    setSearch("");
    setPage(1);
  }}>
    Clear Search
  </button>
</div>

      {loading && <div className="loader"></div>}
      {error && <p>{error}</p>}

      {!loading && !error && (
        <div className="table-container">
         <h2>NDR Records ({totalRecords})</h2>
            {selectedRecord && (
  <div className="shipment-details">
    <h3>Shipment Details</h3>
    <button onClick={() => setSelectedRecord(null)}>
  Close Details
</button>

    <p><strong>NDR ID:</strong> {selectedRecord.ndr_id}</p>
    <p><strong>AWB:</strong> {selectedRecord.awb}</p>
    <p><strong>Brand:</strong> {selectedRecord.brand}</p>
    <p><strong>Failure Reason:</strong> {selectedRecord.reason_code.replaceAll("_", " ")}</p>
    <p><strong>Courier Remark:</strong> {selectedRecord.courier_remark}</p>
    <p><strong>Attempt Number:</strong> {selectedRecord.attempt_no}</p>
    <p><strong>Payment Mode:</strong> {selectedRecord.payment_mode}</p>
    <p><strong>COD Amount:</strong> ₹{selectedRecord.cod_amount}</p>
  </div>
)}

          <table>
            <thead>
              <tr>
                <th>NDR ID</th>
                <th>AWB</th>
                <th>Brand</th>
                <th>Failure Reason</th>
                <th>Payment Mode</th>
                <th>COD Amount</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {records.map((record) => (
                <tr key={record.ndr_id}>
                  <td>{record.ndr_id}</td>
                  <td>{record.awb}</td>
                  <td>{record.brand}</td>
               <td>
          <span className={`reason-badge ${record.reason_code.toLowerCase()}`}>
         {record.reason_code.replaceAll("_", " ")}
      </span>
     </td>
                  <td>{record.payment_mode}</td>
                  <td>₹{record.cod_amount}</td>
                <td>
<button
onClick={() => {
  setSelectedRecord(record);
  setSelectedShipment(record);

  setSessionId(`chat-${record.awb}-${Date.now()}`);

  setChatMessages([
    {
      sender: "agent",
      text: `Hello! I can help you with your ${record.brand} delivery. What would you like to do?`,
    },
  ]);

  setChatInput("");
  reminderShown.current = false;
  handoffShown.current = false;

  console.log("Shipment selected:", record);
  console.log("Shipment AWB:", record.awb);
}}
>
  View Details
</button></td>
                </tr>
              ))}
            </tbody>
          </table>
       
          <div className="pagination">
  <button
    onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
    disabled={page === 1}
  >
    Previous
  </button>

  <span>Page {page}</span>

 <button
  onClick={() => setPage((prev) => prev + 1)}
  disabled={page === totalPages}
>
  Next
</button>
</div>
        </div>
           )}
{/* Operations Dashboard */}
<div className="operations-section">
  <h2>Operations Handoff Dashboard</h2>

  <p>
   Pending Assistance: <strong>
  {handoffs.filter((handoff) => handoff.status === "Pending").length}
</strong>
  </p>

  {handoffLoading && <p>Loading handoff records...</p>}

  {handoffError && <p>{handoffError}</p>}

  {!handoffLoading && !handoffError && handoffs.length === 0 && (
    <p>No pending operations handoffs.</p>
  )}

  {handoffs.length > 0 && (
    <table>
      <thead>
        <tr>
          <th>Session ID</th>
          <th>AWB</th>
          <th>Reason</th>
          <th>Handoff Time</th>
          <th>Status</th>
         <th>Action</th>
        </tr>
      </thead>

      <tbody>
        {handoffs.map((handoff) => (
          <tr key={handoff.sessionId}>
            <td>{handoff.sessionId}</td>
            <td>{handoff.awb}</td>
            <td>{handoff.reason}</td>
            <td>
              {handoff.handoffAt
                ? new Date(handoff.handoffAt).toLocaleString()
                : "Not available"}
            </td>
                    <td>{handoff.status}</td>
            <td>
              {handoff.status === "Pending" ? (
                <button
                  onClick={() => handleResolveHandoff(handoff.sessionId)}
                >
                  Resolve
                </button>
              ) : (
                <span>Completed</span>
              )}
            </td>
          </tr>
        
        ))}
      </tbody>
    </table>
  )}
</div>
      {/* Customer Chat Section */}
      <div className="chat-section">
        <h2>Dellivery Customer Support Chat</h2>

        <div className="chat-window">
          {chatMessages.map((msg, index) => (
            <div
              key={index}
              className={`chat-message ${msg.sender}`}
            >
              <strong>
                {msg.sender === "customer" ? "Customer" : "Dellivery Agent"}
              </strong>

              <p>{msg.text}</p>
            </div>
          ))}

          {chatLoading && (
            <p className="chat-loading">Agent is typing...</p>
          )}
        </div>

        <div className="chat-input-area">
          <input
            type="text"
            placeholder="Type your delivery issue..."
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") sendMessage();
            }}
          />

          <button
            onClick={sendMessage}
            disabled={chatLoading || !chatInput.trim()}
          >
            Send
          </button>
        </div>
      </div>

    </div>
  );
}

export default App;
