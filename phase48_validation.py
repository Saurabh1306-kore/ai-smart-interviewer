"""Independent research only. No production models or application files changed."""
import argparse, hashlib, json, time, platform
from pathlib import Path
import numpy as np
import pandas as pd
import sklearn
from sklearn.model_selection import StratifiedGroupKFold
from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import StandardScaler, OneHotEncoder
from sklearn.pipeline import make_pipeline
from sklearn.svm import SVC
from sklearn.neighbors import KNeighborsClassifier
from sklearn.linear_model import LinearRegression
from sklearn.metrics import accuracy_score, precision_recall_fscore_support, mean_absolute_error, mean_squared_error, r2_score, confusion_matrix
FEATURES='Candidate_Word_Count Reference_Word_Count Candidate_Character_Count Answer_Length_Ratio Unique_Word_Ratio Word_Overlap Jaccard_Similarity Question_Answer_Overlap Keyword_Coverage Semantic_Similarity Question_Answer_Semantic_Similarity Encoded_Difficulty'.split()
LABELS=['Irrelevant','Partially Relevant','Relevant']
def metrics(y,p):
    a,b,c,_=precision_recall_fscore_support(y,p,labels=LABELS,average='macro',zero_division=0)
    return dict(accuracy=accuracy_score(y,p),precision=a,recall=b,f1=c,n=len(y))
def main():
    parser=argparse.ArgumentParser(); parser.add_argument('--dry-run',action='store_true'); parser.add_argument('--dataset',type=Path,default=Path('datasets/processed/feature_engineered_dataset.csv')); parser.add_argument('--output',type=Path,default=Path('reports/phase48_validation')); args=parser.parse_args()
    d=pd.read_csv(args.dataset); raw=len(d); cols=FEATURES+['Job_Role','Difficulty','Response_ID','Question_Group_ID','Candidate_Answer','Answer_Label','Answer_Score']
    if d[cols].isna().any().any() or not np.isfinite(d[FEATURES].to_numpy(float)).all() or not d.Answer_Score.between(0,100).all() or not set(d.Answer_Label).issubset(LABELS) or not d.Response_ID.is_unique: raise ValueError('Dataset audit failed')
    d=d.drop_duplicates(['Question_Group_ID','Candidate_Answer']).reset_index(drop=True)
    X=d[FEATURES+['Job_Role']]; y=d.Answer_Label; g=d.Question_Group_ID
    print('Audit passed:',raw,'rows;',len(d),'unique group/answer pairs')
    if args.dry_run: return
    if args.output.exists(): raise FileExistsError('Choose a new --output directory to preserve prior reports')
    def pre(): return ColumnTransformer([('numeric',StandardScaler(),FEATURES),('role',OneHotEncoder(handle_unknown='ignore',sparse_output=False),['Job_Role'])])
    results=[]; predictions=[]; timings=[]; regression=[]
    for fold,(tr,te) in enumerate(StratifiedGroupKFold(5,shuffle=True,random_state=48).split(X,y,g),1):
        assert not set(g.iloc[tr]) & set(g.iloc[te])
        for name,est in [('SVM',SVC(C=10)),('KNN',KNeighborsClassifier(n_neighbors=5))]:
            model=make_pipeline(pre(),est); t=time.perf_counter(); model.fit(X.iloc[tr],y.iloc[tr]); fit=time.perf_counter()-t; t=time.perf_counter(); p=model.predict(X.iloc[te]); elapsed=time.perf_counter()-t
            results.append(dict(model=name,fold=fold,**metrics(y.iloc[te],p))); timings.append(dict(model=name,fold=fold,fit_seconds=fit,predict_ms_per_row=elapsed*1000/len(te)))
            z=d.iloc[te][['Response_ID','Job_Role','Difficulty','Answer_Label']].copy(); z['model']=name; z['fold']=fold; z['prediction']=p; predictions.append(z)
        reg=make_pipeline(pre(),LinearRegression()); reg.fit(X.iloc[tr],d.Answer_Score.iloc[tr]); actual=d.Answer_Score.iloc[te]; p=np.clip(reg.predict(X.iloc[te]),0,100); regression.append(dict(fold=fold,MAE=mean_absolute_error(actual,p),MSE=mean_squared_error(actual,p),RMSE=np.sqrt(mean_squared_error(actual,p)),R2=r2_score(actual,p)))
        print('Fold',fold,'complete',flush=True)
    z=pd.concat(predictions,ignore_index=True); assert len(z)==2*len(d) and not z.duplicated(['model','Response_ID']).any()
    out=args.output; out.mkdir(parents=True,exist_ok=False)
    pd.DataFrame(results).to_csv(out/'fold_metrics.csv',index=False); pd.DataFrame(timings).to_csv(out/'timings.csv',index=False); pd.DataFrame(regression).to_csv(out/'regression.csv',index=False)
    for key in ['Job_Role','Difficulty']:
        pd.DataFrame([dict(model=m,group=k,**metrics(t.Answer_Label,t.prediction)) for (m,k),t in z.groupby(['model',key])]).to_csv(out/(key+'.csv'),index=False)
    for m,t in z.groupby('model'):
        pd.DataFrame(confusion_matrix(t.Answer_Label,t.prediction,labels=LABELS),index=LABELS,columns=LABELS).to_csv(out/(m+'_confusion.csv'))
    z[z.Answer_Label!=z.prediction].to_csv(out/'errors.csv',index=False)
    summary=dict(scope='Synthetic grouped cross-validation; exploratory, not independent human validation',human_validation='Pending',production_models_changed=False,rows=raw,deduplicated_rows=len(d),group_overlap=0,folds=5,seed=48,dataset_sha256=hashlib.sha256(args.dataset.read_bytes()).hexdigest(),python=platform.python_version(),sklearn=sklearn.__version__,models={m:metrics(t.Answer_Label,t.prediction) for m,t in z.groupby('model')},regression_mean=pd.DataFrame(regression).drop(columns='fold').mean().to_dict())
    (out/'summary.json').write_text(json.dumps(summary,indent=2),encoding='utf-8'); print(json.dumps(summary,indent=2))
if __name__=='__main__': main()
