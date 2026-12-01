import axios from "axios";

const api = axios.create({

    baseURL:
        import.meta.env.VITE_API_URL ||
        "http://127.0.0.1:8000",

    timeout: 300000,

    headers: {
        "Content-Type": "application/json"
    }
});


// Demo password is entered by the user, never embedded in the build.
api.interceptors.request.use(config => {
    if (import.meta.env.VITE_DEMO_PROTECTED === "true") {
        const password = sessionStorage.getItem("interviewer_demo_password");
        if (password) config.headers["X-Demo-Password"] = password;
    }
    const token=sessionStorage.getItem("aisi_account_token");
    if(token) config.headers.Authorization=`Bearer ${token}`;
    return config;
});
export const verifyDemoAccess = async () => (await api.get("/api/demo/access")).data;

// Backend health

export const getHealth = async () =>
    (await api.get("/api/health")).data;


// Question bank

export const getRoles = async () =>
    (await api.get("/api/questions/roles")).data;


export const getTopics = async (jobRole) =>
    (await api.get("/api/questions/topics", {
        params: { job_role: jobRole }
    })).data;


export const getQuestions = async (params) =>
    (await api.get("/api/questions/", {
        params
    })).data;


// Interview lifecycle

export const startInterview = async (data) =>
    (await api.post(
        "/api/interview/start", data
    )).data;


export const submitAnswer = async (sessionId, data) =>
    (await api.post(
        `/api/interview/${sessionId}/answer`,
        data
    )).data;


export const getSession = async (sessionId) =>
    (await api.get(
        `/api/interview/${sessionId}`
    )).data;


export const finishInterview = async (sessionId) =>
    (await api.post(
        `/api/interview/${sessionId}/finish`
    )).data;


export const getResults = async (sessionId) =>
    (await api.get(
        `/api/interview/${sessionId}/results`
    )).data;


// Dashboard

export const getHistory = async () =>
    (await api.get(
        "/api/dashboard/history"
    )).data;


export const getDashboardStats = async () =>
    (await api.get(
        "/api/dashboard/stats"
    )).data;


export default api;
export const getMLDiagnostics = async () => (await api.get("/api/diagnostics")).data;
export const getMLGraph = async (name) => (await api.get(`/api/diagnostics/graphs/${name}`, {responseType: "blob"})).data;

export const downloadInterviewReport = async (id) => {
    const response = await api.get(`/api/interview/${id}/report`, {responseType: "blob"});
    const url = URL.createObjectURL(response.data);
    const link = document.createElement("a");
    link.href = url;
    link.download = `interview_${id}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export const navigateQuestion = async (id, data) => (await api.post(`/api/interview/${id}/navigate`, data)).data;
export const accountRequest=async(method,path,data)=>(await api({method,url:"/api/accounts/"+path,data})).data;

