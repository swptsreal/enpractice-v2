import axiosClient from './axiosClient';

export const ieltsPathApi = {
    getTracks: () => axiosClient.get('/ielts-path/tracks'),

    activateTrack: (trackId) => axiosClient.put(`/ielts-path/tracks/${trackId}/activate`),

    getActivePath: (trackId) =>
        axiosClient.get('/ielts-path/active', trackId ? { params: { trackId } } : undefined),

    getNextStep: () => axiosClient.get('/ielts-path/next-step'),

    getReadiness: (trackId) =>
        axiosClient.get('/ielts-path/readiness', trackId ? { params: { trackId } } : undefined),

    getStrategyLesson: (lessonId, nodeId) =>
        axiosClient.get(
            `/ielts-path/strategy-lessons/${lessonId}`,
            nodeId ? { params: { nodeId } } : undefined
        ),

    completeStrategyLesson: (lessonId, body) =>
        axiosClient.post(`/ielts-path/strategy-lessons/${lessonId}/complete`, body),

    startDiagnostic: () => axiosClient.post('/ielts-path/diagnostic/start'),

    completeDiagnostic: (attemptId, body) =>
        axiosClient.post(`/ielts-path/diagnostic/${attemptId}/complete`, body),

    getLatestDiagnostic: () => axiosClient.get('/ielts-path/diagnostic/latest'),

    getDiagnosticResult: (attemptId) => axiosClient.get(`/ielts-path/diagnostic/${attemptId}`),
};

export default ieltsPathApi;
