const connect = useCallback(async () => {
  setIsConnecting(true);
  setErrorMessage(null);

  try {
    console.log("[VocalBridge] Fetching token directly from VocalBridge...");

    // Call VocalBridge API directly (no backend needed for demo)
    const response = await fetch("https://vocalbridgeai.com/api/v1/token", {
      method: "POST",
      headers: {
        "X-API-Key": "vb_qxCVbc81oZNeKHu5-l_uPipCY80dWcL9vMzEZcNvV5c",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ participant_name: "User" }),
    });

    if (!response.ok) {
      throw new Error(`Failed to get token: ${response.status}`);
    }

    const data = await response.json();
    console.log("[VocalBridge] Token received:", {
      room: data.room_name,
      mode: data.agent_mode,
    });

    const { livekit_url, token, room_name, agent_mode } = data;

    setRoomInfo({
      roomName: room_name || "",
      agentMode: agent_mode || "",
    });

    console.log("[VocalBridge] Connecting to LiveKit room...");
    await room.connect(livekit_url, token);

    console.log("[VocalBridge] Enabling microphone...");
    await room.localParticipant.setMicrophoneEnabled(true);
    setIsMicEnabled(true);

    console.log("[VocalBridge] Voice assistant ready!");
  } catch (error: any) {
    console.error("[VocalBridge] Connection error:", error);
    setErrorMessage(error.message || "Failed to connect");
  } finally {
    setIsConnecting(false);
  }
}, [room]);
