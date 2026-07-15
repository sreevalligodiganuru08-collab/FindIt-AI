import React, { useState, useEffect, useRef } from 'react';
import { messagesApi } from '../utils/api';

const Chat = ({ initialItemId, initialOtherUserId, currentUser, onNavigate }) => {
  const [conversations, setConversations] = useState([]);
  const [activeThread, setActiveThread] = useState(null); // { item, otherUser, messages }
  const [selectedItemId, setSelectedItemId] = useState(initialItemId || null);
  const [selectedOtherUserId, setSelectedOtherUserId] = useState(initialOtherUserId || null);
  
  const [newMessage, setNewMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  
  const messagesEndRef = useRef(null);
  const pollingInterval = useRef(null);

  // Scroll to bottom helper
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Load conversations list
  const loadConversationsList = async (showLoading = true) => {
    if (showLoading) setLoadingList(true);
    try {
      const res = await messagesApi.getConversations();
      if (res.success) {
        setConversations(res.data);
      }
    } catch (err) {
      console.error('Failed to load conversations:', err);
    } finally {
      if (showLoading) setLoadingList(false);
    }
  };

  // Load message logs for selected thread
  const loadThreadMessages = async (itemId, otherUserId, showLoading = false) => {
    if (showLoading) setLoadingMessages(true);
    try {
      const res = await messagesApi.getThread(itemId, otherUserId);
      if (res.success) {
        setActiveThread(res.data);
      }
    } catch (err) {
      console.error('Failed to load messages thread:', err);
    } finally {
      if (showLoading) setLoadingMessages(false);
    }
  };

  // On initial mount / change of starting thread
  useEffect(() => {
    loadConversationsList();
    
    if (selectedItemId && selectedOtherUserId) {
      loadThreadMessages(selectedItemId, selectedOtherUserId, true);
    }
  }, [selectedItemId, selectedOtherUserId]);

  // Set up polling for messages and conversations list
  useEffect(() => {
    pollingInterval.current = setInterval(() => {
      // Refresh list in background
      loadConversationsList(false);

      // Refresh current thread in background
      if (selectedItemId && selectedOtherUserId) {
        loadThreadMessages(selectedItemId, selectedOtherUserId, false);
      }
    }, 4000); // Poll every 4 seconds

    return () => {
      if (pollingInterval.current) clearInterval(pollingInterval.current);
    };
  }, [selectedItemId, selectedOtherUserId]);

  // Auto-scroll when messages update
  useEffect(() => {
    scrollToBottom();
  }, [activeThread?.messages]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedItemId || !selectedOtherUserId) return;

    setSending(true);
    try {
      const res = await messagesApi.sendMessage({
        itemId: selectedItemId,
        receiverId: selectedOtherUserId,
        content: newMessage,
      });

      if (res.success) {
        setNewMessage('');
        // Add to active log immediately
        setActiveThread((prev) => {
          if (!prev) return null;
          return {
            ...prev,
            messages: [...prev.messages, res.data],
          };
        });
        loadConversationsList(false); // Refresh list
      }
    } catch (err) {
      console.error('Failed to send message:', err);
    } finally {
      setSending(false);
    }
  };

  const selectConversation = (itemId, otherUserId) => {
    setSelectedItemId(itemId);
    setSelectedOtherUserId(otherUserId);
  };

  return (
    <div style={styles.container}>
      <h1 className="mb-3" style={{ fontSize: '2rem' }}>Message Center</h1>
      
      <div className="glass-card chat-wrapper" style={styles.chatWrapper}>
        {/* Sidebar: Conversation Threads */}
        <div className="chat-sidebar" style={styles.sidebar}>
          <h3 style={styles.sidebarTitle}>Threads</h3>
          {loadingList ? (
            <div style={styles.sidebarLoading}>Loading threads...</div>
          ) : conversations.length === 0 ? (
            <div style={styles.sidebarEmpty}>
              <p>No active conversations.</p>
              <small style={{ color: 'var(--text-muted)' }}>
                Browse items and click 'Start Live Chat' to talk.
              </small>
            </div>
          ) : (
            <div className="threads-scroll" style={styles.threadsScroll}>
              {conversations.map((convo, idx) => {
                const isSelected =
                  selectedItemId === convo.item._id &&
                  selectedOtherUserId === convo.otherUser._id;
                
                return (
                  <div
                    key={idx}
                    style={{
                      ...styles.threadCard,
                      ...(isSelected ? styles.threadCardSelected : {}),
                    }}
                    onClick={() => selectConversation(convo.item._id, convo.otherUser._id)}
                  >
                    <div style={styles.threadAvatar}>{convo.otherUser.avatar}</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="flex-between">
                        <strong style={styles.threadName}>{convo.otherUser.username}</strong>
                        {convo.unreadCount > 0 && (
                          <span style={styles.unreadBadge}>{convo.unreadCount}</span>
                        )}
                      </div>
                      <div style={styles.threadSubject}>
                        {convo.item.type === 'lost' ? 'Lost' : 'Found'}: {convo.item.title}
                      </div>
                      <div style={styles.threadPreview}>
                        {convo.lastMessage.content}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Pane: Active Messages Thread */}
        <div className="thread-area" style={styles.threadArea}>
          {selectedItemId && selectedOtherUserId ? (
            activeThread ? (
              <div style={styles.chatWindow}>
                {/* Header */}
                <div style={styles.chatHeader}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <span style={{ fontSize: '1.5rem' }}>{activeThread.otherUser.avatar}</span>
                    <div>
                      <h4 style={{ fontSize: '1rem', lineHeight: 1.2 }}>
                        {activeThread.otherUser.username}
                      </h4>
                      <small
                        style={{ color: 'var(--text-secondary)', cursor: 'pointer', textDecoration: 'underline' }}
                        onClick={() => onNavigate('item-details', { id: activeThread.item._id })}
                      >
                        Item: {activeThread.item.title} ({activeThread.item.type})
                      </small>
                    </div>
                  </div>
                  <span className={`badge badge-${activeThread.item.status}`}>
                    {activeThread.item.status}
                  </span>
                </div>

                {/* Messages Panel */}
                <div className="chat-messages-pane" style={styles.chatMessages}>
                  {loadingMessages ? (
                    <div style={{ margin: 'auto', textAlign: 'center', color: 'var(--text-secondary)' }}>
                      Loading chat thread...
                    </div>
                  ) : activeThread.messages.length === 0 ? (
                    <div style={{ margin: 'auto', textAlign: 'center', color: 'var(--text-muted)' }}>
                      Chat channel opened. Say hello.
                    </div>
                  ) : (
                    activeThread.messages.map((msg) => {
                      const isSentByMe = msg.sender._id.toString() === currentUser?._id.toString();
                      
                      return (
                        <div
                          key={msg._id}
                          className={`message-bubble ${
                            isSentByMe ? 'message-sent' : 'message-received'
                          }`}
                          style={{
                            maxWidth: '70%',
                            alignSelf: isSentByMe ? 'flex-end' : 'flex-start',
                            padding: '0.75rem 1rem',
                            borderRadius: 'var(--radius-md)',
                            background: isSentByMe ? 'var(--accent-primary)' : 'var(--bg-tertiary)',
                            border: isSentByMe ? 'none' : 'var(--border-glass)',
                            color: 'var(--text-primary)',
                          }}
                        >
                          <div>{msg.content}</div>
                          <div style={styles.messageTime}>
                            {new Date(msg.createdAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Footer Send Input */}
                <form onSubmit={handleSendMessage} style={styles.chatInputRow}>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Write a secure message..."
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    style={{ flex: 1 }}
                    disabled={sending || activeThread.item.status === 'resolved'}
                  />
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={sending || !newMessage.trim() || activeThread.item.status === 'resolved'}
                  >
                    {sending ? 'Sending...' : 'Send'}
                  </button>
                </form>
              </div>
            ) : (
              <div style={styles.messagesCenterLoading}>
                <div className="pulse">Connecting secure channel...</div>
              </div>
            )
          ) : (
            <div style={styles.noActiveThread}>
              <span style={{ fontSize: '2rem', fontWeight: 800 }}>Inbox</span>
              <h3>No Thread Selected</h3>
              <p style={{ color: 'var(--text-secondary)', marginTop: '0.25rem', fontSize: '0.9rem' }}>
                Pick an existing message thread on the left or contact someone from item details.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const styles = {
  container: {
    paddingBottom: '3rem',
  },
  chatWrapper: {
    display: 'flex',
    height: '600px',
    padding: 0,
    overflow: 'hidden',
  },
  sidebar: {
    width: '320px',
    borderRight: 'var(--border-glass)',
    background: 'rgba(255, 255, 255, 0.01)',
    display: 'flex',
    flexDirection: 'column',
  },
  sidebarTitle: {
    padding: '1.25rem 1.5rem',
    borderBottom: 'var(--border-glass)',
    fontSize: '1.15rem',
  },
  sidebarLoading: {
    padding: '2rem',
    textAlign: 'center',
    color: 'var(--text-secondary)',
  },
  sidebarEmpty: {
    padding: '2rem',
    textAlign: 'center',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
    fontSize: '0.9rem',
    color: 'var(--text-secondary)',
    margin: 'auto 0',
  },
  threadsScroll: {
    flex: 1,
    overflowY: 'auto',
  },
  threadCard: {
    display: 'flex',
    gap: '1rem',
    padding: '1.25rem 1.5rem',
    borderBottom: '1px solid rgba(255, 255, 255, 0.03)',
    cursor: 'pointer',
    transition: 'var(--transition)',
    alignItems: 'center',
  },
  threadCardSelected: {
    background: 'rgba(99, 102, 241, 0.08)',
    borderLeft: '3px solid var(--accent-primary)',
  },
  threadAvatar: {
    fontSize: '1.75rem',
    background: 'rgba(255, 255, 255, 0.05)',
    width: '45px',
    height: '45px',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  threadName: {
    fontSize: '0.95rem',
    color: 'var(--text-primary)',
  },
  unreadBadge: {
    background: 'var(--accent-glow)',
    color: 'var(--bg-primary)',
    fontWeight: '700',
    fontSize: '0.7rem',
    borderRadius: '9999px',
    padding: '0.1rem 0.4rem',
    minWidth: '18px',
    textAlign: 'center',
  },
  threadSubject: {
    fontSize: '0.8rem',
    color: 'var(--text-secondary)',
    marginTop: '0.15rem',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  threadPreview: {
    fontSize: '0.75rem',
    color: 'var(--text-muted)',
    marginTop: '0.25rem',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  threadArea: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    background: 'rgba(255, 255, 255, 0.005)',
  },
  noActiveThread: {
    margin: 'auto',
    textAlign: 'center',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '0.5rem',
  },
  messagesCenterLoading: {
    margin: 'auto',
    textAlign: 'center',
    color: 'var(--text-secondary)',
  },
  chatWindow: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
  },
  chatHeader: {
    padding: '1.25rem 1.5rem',
    borderBottom: 'var(--border-glass)',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    background: 'rgba(255, 255, 255, 0.02)',
  },
  chatMessages: {
    flex: 1,
    overflowY: 'auto',
    padding: '1.5rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '1rem',
  },
  messageTime: {
    fontSize: '0.65rem',
    opacity: 0.6,
    textAlign: 'right',
    marginTop: '0.25rem',
  },
  chatInputRow: {
    padding: '1.25rem 1.5rem',
    borderTop: 'var(--border-glass)',
    display: 'flex',
    gap: '1rem',
    background: 'rgba(255, 255, 255, 0.01)',
  },
};

export default Chat;
