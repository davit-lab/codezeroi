
import Gun from 'gun';
import { UserApproval, QuizResults } from '../types';

// ვიყენებთ უფრო საიმედო Peers სიას სინქრონიზაციისთვის
const gun = Gun({
  peers: [
    'https://gun-manhattan.herokuapp.com/gun',
    'https://peer.wall.org/gun',
    'https://gundb-relay.herokuapp.com/gun',
    'https://gun-usw.herokuapp.com/gun',
    'https://gun-euw.herokuapp.com/gun'
  ],
  localStorage: true // ჩართულია ლოკალური ქეშირება უკეთესი P2P სინქრონიზაციისთვის
});

// უნიკალური გასაღები, რათა სხვა აპლიკაციების მონაცემებში არ აირიოს
const BASE_KEY = 'georgia_web_academy_exam_v3_secure';
const examRoom = gun.get(BASE_KEY);
const certRegistry = gun.get(`${BASE_KEY}_certificates`);

export const db = {
  requestAccess: (name: string, callback: (id: string) => void) => {
    const id = 'user_' + Math.random().toString(36).substring(2, 9);
    const data = { 
      id, 
      name, 
      status: 'pending', 
      timestamp: Date.now() 
    };
    
    // ვინახავთ მოთხოვნას
    examRoom.get('approvals').get(id).put(data);
    callback(id);
  },

  approveUser: (id: string) => {
    examRoom.get('approvals').get(id).get('status').put('approved');
  },

  subscribeToApprovals: (callback: (approvals: UserApproval[]) => void) => {
    const approvalsMap: Record<string, UserApproval> = {};
    
    const listener = examRoom.get('approvals').map().on((data: any, key: string) => {
      if (data && typeof data === 'object' && data.name) {
        approvalsMap[key] = {
          id: data.id,
          name: data.name,
          status: data.status,
          timestamp: data.timestamp
        };
        // ვაბრუნებთ მხოლოდ ვალიდურ მოთხოვნებს
        callback(Object.values(approvalsMap).filter(a => a && a.id));
      } else if (data === null) {
        delete approvalsMap[key];
        callback(Object.values(approvalsMap));
      }
    });

    return {
      off: () => {
        examRoom.get('approvals').off();
      }
    };
  },

  subscribeToUserStatus: (id: string, callback: (status: string) => void) => {
    const node = examRoom.get('approvals').get(id).get('status');
    node.on((status: string) => {
      if (status) callback(status);
    });
    return {
      off: () => node.off()
    };
  },

  saveCertificate: (certId: string, data: QuizResults) => {
    certRegistry.get(certId).put(data);
  },

  getCertificate: (certId: string, callback: (data: QuizResults | null) => void) => {
    certRegistry.get(certId).once((data: any) => {
      if (data && data.userName) {
        // Gun.js ამატებს შიდა _ გასაღებს, რომელსაც ვფილტრავთ
        const { _, ...cleanData } = data;
        callback(cleanData as QuizResults);
      } else {
        callback(null);
      }
    });
  },

  clearAll: () => {
    // P2P ქსელში სრული წაშლა რთულია, ამიტომ ვცვლით სტატუსებს ან ვასუფთავებთ ნოდს
    examRoom.get('approvals').map().once((data, key) => {
        examRoom.get('approvals').get(key).put(null as any);
    });
  }
};
