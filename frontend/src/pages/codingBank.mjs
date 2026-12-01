export const challenges = [
["sum","Beginner","Mathematics","Read two integers on one line and print their sum.","a,b=map(int,input().split())\nprint(a+b)",[["2 3","5"],["-4 1","-3"],["0 0","0"]],"Use split and map."],
["reverse","Beginner","Strings","Read a line and print it reversed.","print(input()[::-1])",[["hello","olleh"],["abc","cba"],["a","a"]],"Try slicing."],
["maximum","Beginner","Arrays","Read space-separated integers and print the largest.","print(max(map(int,input().split())))",[["1 4 2","4"],["-9 -2","-2"],["7","7"]],"Use max."],
["sort","Intermediate","Sorting","Read integers and print them sorted, separated by spaces.","print(*sorted(map(int,input().split())))",[["3 1 2","1 2 3"],["2 2 -1","-1 2 2"],["9","9"]],"Use sorted."],
["search","Intermediate","Searching","Read integers on line one and a target on line two. Print its first zero-based index or -1.","a=list(map(int,input().split()))\nx=int(input())\nprint(a.index(x) if x in a else -1)",[["1 2 3\n2","1"],["2 2 3\n2","0"],["1 3\n2","-1"]],"Check membership first."],
["gcd","Intermediate","Mathematics","Read two positive integers and print their greatest common divisor.","a,b=map(int,input().split())\nwhile b:a,b=b,a%b\nprint(a)",[["12 18","6"],["7 13","1"],["9 9","9"]],"Use Euclid's algorithm."],
["unique","Advanced","Arrays","Print distinct integers in first occurrence order, separated by spaces.","print(*dict.fromkeys(map(int,input().split())))",[["3 1 3 2","3 1 2"],["1 1","1"],["-1 0 -1","-1 0"]],"Track seen values."],
["brackets","Advanced","Stacks","Read a string containing only parentheses. Print YES if balanced, otherwise NO.","n=0\nok=True\nfor c in input():\n n+=1 if c=='(' else -1\n if n<0:ok=False\nprint('YES' if ok and n==0 else 'NO')",[["(())","YES"],[")(","NO"],["(()","NO"]],"Track balance and reject negative prefixes."],
["subarray","Advanced","Arrays","Read nonempty integers and print the maximum contiguous subarray sum.","a=list(map(int,input().split()))\nbest=cur=a[0]\nfor x in a[1:]:\n cur=max(x,cur+x)\n best=max(best,cur)\nprint(best)",[["-2 3 -1 4","6"],["-5 -2 -9","-2"],["1 2 3","6"]],"Use Kadane's algorithm."]
].map(([id,level,topic,prompt,solution,cases,hint])=>({id,level,topic,prompt,solution,cases,hint}));
export const normalize = s => String(s).replace(/\r\n/g,"\n").trim();
export const passed = (actual,expected) => normalize(actual)===normalize(expected);

